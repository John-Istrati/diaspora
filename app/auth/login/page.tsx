import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/components/forms/login-form";

export default function LoginPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="space-y-3">
          <h1 className="text-2xl font-semibold">Demo Mode</h1>
          <p className="text-sm text-slate-600">
            Autentificarea este indisponibilă fără Supabase API.
          </p>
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
          <h1 className="text-2xl font-semibold">Intră în cont</h1>
          <p className="text-sm text-slate-600">Continuă în Diaspora Hub.</p>
        </div>
        <LoginForm />
        <p className="text-sm text-slate-600">
          Nu ai cont? <Link href="/auth/signup" className="text-primary">Înregistrează-te</Link>
        </p>
      </Card>
    </div>
  );
}
