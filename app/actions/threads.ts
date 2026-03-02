"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";

export async function createThreadAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "other");
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 6);
  const locationCountryId = Number(formData.get("location_country_id") ?? 0);
  const locationCityId = Number(formData.get("location_city_id") ?? 0);
  const interestCountryId = Number(formData.get("interest_country_id") ?? 0);

  if (!title || !body || !locationCountryId || !locationCityId || !interestCountryId) {
    return { ok: false, message: "Completează toate câmpurile pentru discuție." };
  }

  const { data, error } = await supabase
    .from("threads")
    .insert({
      author_id: user.id,
      title,
      body,
      category,
      tags,
      location_country_id: locationCountryId,
      location_city_id: locationCityId,
      interest_country_id: interestCountryId
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/cities/${locationCityId}`);
  revalidatePath("/explore");
  revalidatePath("/");

  return { ok: true, message: "Discuție creată.", threadId: data.id };
}

export async function updateThreadAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const threadId = Number(formData.get("thread_id") ?? 0);
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!threadId || !title || !body) {
    return { ok: false, message: "Date invalide." };
  }

  const { error } = await supabase
    .from("threads")
    .update({ title, body, updated_at: new Date().toISOString() })
    .eq("id", threadId)
    .eq("author_id", user.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/threads/${threadId}`);
  return { ok: true, message: "Discuție actualizată." };
}

export async function likeThreadAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();
  const threadId = Number(formData.get("thread_id") ?? 0);

  if (!threadId) {
    return { ok: false, message: "Thread invalid." };
  }

  const { error } = await supabase.from("likes").upsert(
    {
      user_id: user.id,
      thread_id: threadId,
      comment_id: null
    },
    {
      onConflict: "user_id,thread_id"
    }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/threads/${threadId}`);
  return { ok: true, message: "Ai apreciat discuția." };
}
