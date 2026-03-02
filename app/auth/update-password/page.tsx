import Link from "next/link";
import { Card } from "@/components/ui/card";
import { hasSupabaseEnv } from "@/lib/env";
import { UpdatePasswordForm } from "@/components/forms/update-password-form";

export default function UpdatePasswordPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="space-y-3">
          <h1 className="text-2xl font-semibold">Demo Mode</h1>
          <p className="text-sm text-slate-600">Actualizarea parolei este disponibilă după conectarea Supabase.</p>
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
          <h1 className="text-2xl font-semibold">Setează parola nouă</h1>
          <p className="text-sm text-slate-600">
            Pagina este validă după ce deschizi linkul de resetare primit pe email.
          </p>
        </div>
        <UpdatePasswordForm />
      </Card>
    </div>
  );
}
