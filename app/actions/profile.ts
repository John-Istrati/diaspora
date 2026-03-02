"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const displayName = String(formData.get("display_name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim();
  const recoveryEmail = String(formData.get("recovery_email") ?? "").trim().toLowerCase();
  const recoveryPhone = String(formData.get("recovery_phone") ?? "").trim();
  const countryId = Number(formData.get("country_id") ?? 0) || null;
  const cityId = Number(formData.get("city_id") ?? 0) || null;
  const languagesRaw = String(formData.get("languages") ?? "Română");
  const languages = languagesRaw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!displayName) {
    return { ok: false, message: "Numele afișat este obligatoriu." };
  }

  const updatePayload = {
    display_name: displayName,
    bio: bio || null,
    avatar_url: avatarUrl || null,
    recovery_email: recoveryEmail || null,
    recovery_phone: recoveryPhone || null,
    country_id: countryId,
    city_id: cityId,
    languages: languages.length ? languages : ["Română"]
  };

  let { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", user.id);

  if (error?.message?.toLowerCase().includes("avatar_url")) {
    const fallbackPayload = {
      display_name: displayName,
      bio: bio || null,
      recovery_email: recoveryEmail || null,
      recovery_phone: recoveryPhone || null,
      country_id: countryId,
      city_id: cityId,
      languages: languages.length ? languages : ["Română"]
    };

    ({ error } = await supabase.from("profiles").update(fallbackPayload).eq("id", user.id));
  }

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/profile/${user.id}`);
  revalidatePath("/");
  return { ok: true, message: "Profil actualizat." };
}
