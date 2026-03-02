import Link from "next/link";
import { Card } from "@/components/ui/card";
import { hasSupabaseEnv } from "@/lib/env";
import { PasswordRecoveryForm } from "@/components/forms/password-recovery-form";

export default function RecoverPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="space-y-3">
          <h1 className="text-2xl font-semibold">Demo Mode</h1>
          <p className="text-sm text-slate-600">Resetarea parolei este disponibilă după conectarea Supabase.</p>
          <Link href="/" className="text-sm font-medium text-primary">
            Înapoi la home
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Ai uitat parola?</h1>
          <p className="text-sm text-slate-600">
            Introdu emailul contului sau datele de recovery setate în profil.
          </p>
        </div>
        <PasswordRecoveryForm />
        <p className="text-xs text-slate-500">
          Linkul de resetare este trimis pe emailul asociat contului.
        </p>
      </Card>
    </div>
  );
}
