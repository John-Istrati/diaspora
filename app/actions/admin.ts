"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/server-helpers";

export async function closeReportAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const reportId = Number(formData.get("report_id") ?? 0);

  if (!reportId) {
    return { ok: false, message: "Raport invalid." };
  }

  const { error } = await supabase
    .from("reports")
    .update({ status: "closed" })
    .eq("id", reportId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  return { ok: true, message: "Raport închis." };
}

export async function removeThreadAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const threadId = Number(formData.get("thread_id") ?? 0);

  if (!threadId) {
    return { ok: false, message: "Thread invalid." };
  }

  const { error } = await supabase.from("threads").update({ status: "removed" }).eq("id", threadId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  revalidatePath(`/threads/${threadId}`);
  return { ok: true, message: "Thread eliminat." };
}

export async function removeCommentAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const commentId = Number(formData.get("comment_id") ?? 0);

  if (!commentId) {
    return { ok: false, message: "Comentariu invalid." };
  }

  const { error } = await supabase
    .from("comments")
    .update({ status: "removed" })
    .eq("id", commentId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  return { ok: true, message: "Comentariu eliminat." };
}

export async function lockThreadAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const threadId = Number(formData.get("thread_id") ?? 0);

  if (!threadId) return { ok: false, message: "Thread invalid." };

  const { error } = await supabase.from("threads").update({ status: "locked" }).eq("id", threadId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  revalidatePath(`/threads/${threadId}`);
  return { ok: true, message: "Thread blocat." };
}

export async function banUserAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const userId = String(formData.get("user_id") ?? "");
  const reason = String(formData.get("reason") ?? "Moderare").trim();

  if (!userId) return { ok: false, message: "User invalid." };

  const { error } = await supabase.from("bans").insert({ user_id: userId, reason });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  return { ok: true, message: "Utilizator banat." };
}

export async function verifyUserAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const userId = String(formData.get("user_id") ?? "");

  if (!userId) return { ok: false, message: "User invalid." };

  const { error } = await supabase
    .from("profiles")
    .update({ is_verified: true })
    .eq("id", userId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  revalidatePath(`/profile/${userId}`);
  return { ok: true, message: "Utilizator verificat." };
}

export async function setAmbassadorAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const cityId = Number(formData.get("city_id") ?? 0);
  const userId = String(formData.get("user_id") ?? "");

  if (!cityId || !userId) {
    return { ok: false, message: "Date invalide." };
  }

  const { error } = await supabase.from("city_ambassadors").upsert(
    {
      city_id: cityId,
      user_id: userId
    },
    {
      onConflict: "city_id"
    }
  );

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin");
  return { ok: true, message: "Ambasador setat." };
}

export async function seedWelcomeThreadsAction() {
  await requireAdmin();
  const supabase = createClient();

  const { data, error } = await supabase.rpc("seed_welcome_threads");

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/explore");
  return {
    ok: true,
    message: `Thread-uri welcome generate: ${data ?? 0}.`
  };
}
