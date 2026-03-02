"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function signUpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const recoveryEmail = String(formData.get("recovery_email") ?? "").trim().toLowerCase();
  const recoveryPhone = String(formData.get("recovery_phone") ?? "").trim();

  if (!email || !password || !displayName) {
    return { ok: false, message: "Completează toate câmpurile." };
  }

  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback`,
      data: {
        display_name: displayName
      }
    }
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  if (data.user?.id) {
    await supabase.from("profiles").upsert({
      id: data.user.id,
      display_name: displayName,
      languages: ["Română"],
      recovery_email: recoveryEmail || null,
      recovery_phone: recoveryPhone || null
    });
  }

  return {
    ok: true,
    message: "Cont creat. Verifică emailul pentru confirmare înainte de a posta."
  };
}

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        ok: false,
        message: "Emailul nu este confirmat. Verifică inbox/spam sau retrimite emailul de confirmare."
      };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/");
  return { ok: true, message: "Autentificare reușită." };
}

export async function resendConfirmationAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    return { ok: false, message: "Introdu emailul pentru retrimitere." };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback`
    }
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  return { ok: true, message: "Emailul de confirmare a fost retrimis." };
}

export async function signOutAction() {
  const supabase = createClient();
  await supabase.auth.signOut();
  revalidatePath("/");
  return { ok: true };
}
