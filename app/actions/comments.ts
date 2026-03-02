"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";

export async function createCommentAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const threadId = Number(formData.get("thread_id") ?? 0);
  const body = String(formData.get("body") ?? "").trim();
  const parentCommentId = Number(formData.get("parent_comment_id") ?? 0) || null;

  if (!threadId || !body) {
    return { ok: false, message: "Comentariu invalid." };
  }

  const { error } = await supabase.from("comments").insert({
    thread_id: threadId,
    author_id: user.id,
    body,
    parent_comment_id: parentCommentId
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  await supabase
    .from("threads")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", threadId);

  revalidatePath(`/threads/${threadId}`);
  revalidatePath(`/profile/${user.id}`);

  return { ok: true, message: "Comentariu adăugat." };
}

export async function likeCommentAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const commentId = Number(formData.get("comment_id") ?? 0);
  const threadId = Number(formData.get("thread_id") ?? 0);

  if (!commentId || !threadId) {
    return { ok: false, message: "Comentariu invalid." };
  }

  const { error } = await supabase.from("likes").upsert(
    {
      user_id: user.id,
      comment_id: commentId,
      thread_id: null
    },
    {
      onConflict: "user_id,comment_id"
    }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/threads/${threadId}`);
  return { ok: true, message: "Ai apreciat comentariul." };
}
