import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { SignupForm } from "@/components/forms/signup-form";

export default function SignupPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="space-y-3">
          <h1 className="text-2xl font-semibold">Demo Mode</h1>
          <p className="text-sm text-slate-600">
            Înregistrarea este indisponibilă fără Supabase API.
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
          <h1 className="text-2xl font-semibold">Creează cont</h1>
          <p className="text-sm text-slate-600">Verificarea emailului este necesară pentru postări.</p>
        </div>
        <SignupForm />
        <p className="text-sm text-slate-600">
          Ai deja cont? <Link href="/auth/login" className="text-primary">Intră în cont</Link>
        </p>
      </Card>
    </div>
  );
}
