"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { askAssistant, getAvailableAiProviders, type AiProvider } from "@/lib/ai/assistant";
import { requireSuperAdmin } from "@/lib/server-helpers";
import { createClient } from "@/lib/supabase/server";
import { resolveUserIdFromIdentifier } from "@/lib/admin/user-resolver";

const roleSchema = z.enum(["user", "admin", "super_admin"]);

type PlatformSnapshot = {
  users: number | null;
  admins: number | null;
  superAdmins: number | null;
  threads: number | null;
  comments: number | null;
  openReports: number | null;
  activeBans: number | null;
  newsItems: number | null;
};

function buildSystemPrompt(snapshot: PlatformSnapshot) {
  return `
Ești asistent tehnic pentru platforma Diaspora Hub.
Context platformă (snapshot curent):
${JSON.stringify(snapshot, null, 2)}

Reguli:
- răspunde concis, practic, în limba română;
- prioritizează management operațional, moderare, performanță și stabilitate;
- când oferi troubleshooting, separă: "Diagnostic", "Acțiuni imediate", "Prevenție";
- pentru bug-uri frontend/backend, cere explicit pași de reproducere dacă lipsesc;
- nu recomanda funcții de plăți/escrow/transfer bani.
`.trim();
}

async function getPlatformSnapshot(supabase: ReturnType<typeof createClient>): Promise<PlatformSnapshot> {
  const [
    usersCount,
    adminsCount,
    superAdminsCount,
    threadsCount,
    commentsCount,
    openReportsCount,
    activeBansCount,
    newsCount
  ] = await Promise.all([
    supabase.from("profiles").select("id", { head: true, count: "exact" }),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).eq("role", "admin"),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).eq("role", "super_admin"),
    supabase.from("threads").select("id", { head: true, count: "exact" }).neq("status", "removed"),
    supabase.from("comments").select("id", { head: true, count: "exact" }).eq("status", "active"),
    supabase.from("reports").select("id", { head: true, count: "exact" }).eq("status", "open"),
    supabase.from("bans").select("id", { head: true, count: "exact" }),
    supabase.from("news_items").select("id", { head: true, count: "exact" })
  ]);

  return {
    users: usersCount.count ?? null,
    admins: adminsCount.count ?? null,
    superAdmins: superAdminsCount.count ?? null,
    threads: threadsCount.count ?? null,
    comments: commentsCount.count ?? null,
    openReports: openReportsCount.count ?? null,
    activeBans: activeBansCount.count ?? null,
    newsItems: newsCount.count ?? null
  };
}

export async function updateUserRoleAction(formData: FormData) {
  const me = await requireSuperAdmin();
  const supabase = createClient();

  const identifier = String(formData.get("user_identifier") ?? "").trim();
  const parsedRole = roleSchema.safeParse(String(formData.get("role") ?? "user"));

  if (!identifier) {
    return { ok: false, message: "Introdu UUID-ul sau emailul utilizatorului." };
  }

  if (!parsedRole.success) {
    return { ok: false, message: "Rol invalid." };
  }

  const targetUserId = await resolveUserIdFromIdentifier(identifier);
  if (!targetUserId) {
    return { ok: false, message: "Utilizatorul nu a fost găsit." };
  }

  if (targetUserId === me.id && parsedRole.data !== "super_admin") {
    return { ok: false, message: "Nu îți poți elimina propriul rol de super admin." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: parsedRole.data })
    .eq("id", targetUserId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/super-admin");
  revalidatePath("/noutati");
  revalidatePath(`/profile/${targetUserId}`);
  return { ok: true, message: `Rol actualizat: ${targetUserId} → ${parsedRole.data}.` };
}

export async function runSuperAdminAiAction(formData: FormData) {
  const me = await requireSuperAdmin();
  const supabase = createClient();

  const provider = String(formData.get("provider") ?? "openai").trim() as AiProvider;
  const userMessage = String(formData.get("message") ?? "").trim();

  if (!userMessage) {
    return { ok: false, message: "Scrie mesajul pentru asistent." };
  }

  if (userMessage.length > 3500) {
    return { ok: false, message: "Mesaj prea lung (maxim 3500 caractere)." };
  }

  const availableProviders = getAvailableAiProviders();
  if (!availableProviders.length) {
    return {
      ok: false,
      message: "Lipsesc cheile OPENAI_API_KEY / ANTHROPIC_API_KEY în environment."
    };
  }

  if (!availableProviders.includes(provider)) {
    return { ok: false, message: "Provider indisponibil în environment." };
  }

  try {
    const snapshot = await getPlatformSnapshot(supabase);
    const result = await askAssistant({
      provider,
      userMessage,
      systemPrompt: buildSystemPrompt(snapshot)
    });

    const { data, error } = await supabase
      .from("ai_assistant_logs")
      .insert({
        user_id: me.id,
        provider: result.provider,
        model: result.model,
        user_message: userMessage,
        assistant_message: result.text
      })
      .select("id,provider,model,user_message,assistant_message,created_at")
      .single();

    if (error) {
      return { ok: false, message: error.message };
    }

    revalidatePath("/super-admin");
    return {
      ok: true,
      message: "Răspuns generat.",
      answer: result.text,
      log: data
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Asistentul AI nu a putut răspunde."
    };
  }
}
