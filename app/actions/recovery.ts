"use server";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";

function normalizePhone(input: string) {
  return input.replace(/[^\d+]/g, "");
}

async function resolveEmailFromRecoveryIdentifier(identifier: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  const admin = createAdminClient();

  const lowered = identifier.toLowerCase();
  if (lowered.includes("@")) {
    const { data: directProfile, error } = await admin
      .from("profiles")
      .select("id")
      .eq("recovery_email", lowered)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (directProfile?.id) {
      const user = await admin.auth.admin.getUserById(directProfile.id);
      if (user.error) throw new Error(user.error.message);
      return user.data.user?.email ?? null;
    }

    return lowered;
  }

  const normalizedPhone = normalizePhone(identifier);
  if (!normalizedPhone) return null;

  const { data: profiles, error } = await admin
    .from("profiles")
    .select("id,recovery_phone")
    .not("recovery_phone", "is", null)
    .limit(5000);

  if (error) {
    throw new Error(error.message);
  }

  const matched = (profiles ?? []).find(
    (profile) => normalizePhone(String(profile.recovery_phone ?? "")) === normalizedPhone
  );

  if (!matched?.id) {
    return null;
  }

  const user = await admin.auth.admin.getUserById(matched.id);
  if (user.error) throw new Error(user.error.message);
  return user.data.user?.email ?? null;
}

export async function requestPasswordRecoveryAction(formData: FormData) {
  if (!hasSupabaseEnv()) {
    return { ok: false, message: "Recovery indisponibil fără configurare Supabase." };
  }

  const identifier = String(formData.get("identifier") ?? "").trim();
  if (!identifier) {
    return { ok: false, message: "Introdu emailul sau telefonul de recovery." };
  }

  const supabase = createClient();

  try {
    const resolvedEmail = await resolveEmailFromRecoveryIdentifier(identifier);
    if (resolvedEmail) {
      await supabase.auth.resetPasswordForEmail(resolvedEmail, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/update-password`
      });
    } else if (identifier.includes("@")) {
      await supabase.auth.resetPasswordForEmail(identifier, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/update-password`
      });
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Nu am putut iniția recovery."
    };
  }

  return {
    ok: true,
    message:
      "Dacă datele introduse corespund unui cont, linkul de resetare a fost trimis pe emailul asociat contului."
  };
}
