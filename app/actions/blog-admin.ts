"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/server-helpers";
import { createClient } from "@/lib/supabase/server";
import { resolveUserIdFromIdentifier } from "@/lib/admin/user-resolver";

export async function approveBlogAuthorAction(formData: FormData) {
  const me = await requireSuperAdmin();
  const supabase = createClient();
  const identifier = String(formData.get("user_identifier") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (!identifier) {
    return { ok: false, message: "Introdu UUID-ul sau emailul utilizatorului." };
  }

  const targetUserId = await resolveUserIdFromIdentifier(identifier);
  if (!targetUserId) {
    return { ok: false, message: "Utilizatorul nu a fost găsit." };
  }

  const { error } = await supabase.from("blog_author_approvals").upsert(
    {
      user_id: targetUserId,
      approved_by: me.id,
      note: note || null
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/super-admin");
  revalidatePath("/blog");
  return { ok: true, message: `Aprobare acordată pentru ${targetUserId}.` };
}

export async function revokeBlogAuthorAction(formData: FormData) {
  await requireSuperAdmin();
  const supabase = createClient();
  const userId = String(formData.get("user_id") ?? "").trim();

  if (!userId) {
    return { ok: false, message: "User invalid." };
  }

  const { error } = await supabase.from("blog_author_approvals").delete().eq("user_id", userId);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/super-admin");
  revalidatePath("/blog");
  return { ok: true, message: "Aprobarea a fost retrasă." };
}
