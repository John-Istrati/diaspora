"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";

function normalizePair(a: string, b: string) {
  return a < b ? [a, b] : [b, a];
}

export async function startConversationAction(formData: FormData) {
  const me = await requireUser();
  const supabase = createClient();
  const targetUserId = String(formData.get("target_user_id") ?? "");

  if (!targetUserId || targetUserId === me.id) {
    return { ok: false, message: "Utilizator invalid." };
  }

  const [userA, userB] = normalizePair(me.id, targetUserId);

  const { data: existing } = await supabase
    .from("conversations")
    .select("id")
    .eq("user_a", userA)
    .eq("user_b", userB)
    .maybeSingle();

  if (existing?.id) {
    return { ok: true, conversationId: existing.id, message: "Conversație existentă." };
  }

  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_a: userA, user_b: userB })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/inbox");
  return { ok: true, conversationId: data.id, message: "Conversație creată." };
}

export async function sendMessageAction(formData: FormData) {
  const me = await requireUser();
  const supabase = createClient();

  const conversationId = Number(formData.get("conversation_id") ?? 0);
  const body = String(formData.get("body") ?? "").trim();

  if (!conversationId || !body) {
    return { ok: false, message: "Mesaj invalid." };
  }

  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: me.id,
    body
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/inbox");
  return { ok: true, message: "Mesaj trimis." };
}
