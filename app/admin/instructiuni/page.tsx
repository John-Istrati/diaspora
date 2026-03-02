import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { requireAdmin } from "@/lib/server-helpers";
import { Card } from "@/components/ui/card";

const adminOps = [
  "Verifică zilnic queue-ul de raportări (`/admin`) și închide cazurile rezolvate.",
  "Verifică `Admin Marketplace` (`/admin/marketplace`) pentru anunțurile în review.",
  "La respingerea unui anunț plătit, confirmă că refund-ul Stripe s-a făcut automat.",
  "Folosește `Blochează` pentru thread-uri volatile și `Șterge` doar pentru abuz clar.",
  "Pentru conturi cu risc: verifică profilul, aplică `Ban` cu motiv explicit și documentează intern.",
  "Răspunde rapid la auto-flag spam (raportări cu motiv `auto-flag`).",
  "Setează ambasadori de oraș doar pentru membri activi și de încredere."
];

const serverOps = [
  "Monitorizare: în Supabase verifică Logs (PostgREST + Auth) și rata de erori 4xx/5xx.",
  "Auth: confirmă că `Site URL` și `Redirect URLs` includ domeniul curent + `/auth/callback`.",
  "News cron: verifică rulările `/api/cron/news-sync` și statusul feed-urilor externe.",
  "Marketplace cron: verifică `/api/cron/marketplace-expire` pentru expirarea automată la 30 zile.",
  "Stripe: verifică webhook `/api/stripe/webhook` și event-urile `checkout.session.*` / `charge.refunded`.",
  "Bază date: rulează migrările în ordine, apoi seed (`seed.sql`) când mediul este nou.",
  "Escaladare: incidentele cu downtime sau auth failure se escaladează imediat la super admin."
];

export default async function AdminInstructionsPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Instrucțiuni Admin</h1>
        <Card>Demo Mode: instrucțiunile operaționale complete sunt pentru mediu conectat la Supabase.</Card>
      </div>
    );
  }

  await requireAdmin();

  return (
    <div className="space-y-6">
      <section className="dh-glass rounded-3xl p-6 md:p-8">
        <p className="dh-subtle-label">Playbook operațional</p>
        <h1 className="mt-2 text-4xl font-semibold">Instrucțiuni Admin</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          Ghid detaliat pentru moderare, operare platformă și pași de intervenție în caz de probleme.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/admin"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Înapoi la Dashboard Admin
          </Link>
          <Link
            href="/ghid"
            className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40"
          >
            Ghid utilizatori
          </Link>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <Card className="space-y-2">
          <h2 className="text-xl font-semibold">1) Moderare comunitate</h2>
          {adminOps.map((item) => (
            <p key={item} className="text-sm text-slate-700">
              • {item}
            </p>
          ))}
        </Card>

        <Card className="space-y-2">
          <h2 className="text-xl font-semibold">2) Operare server și platformă</h2>
          {serverOps.map((item) => (
            <p key={item} className="text-sm text-slate-700">
              • {item}
            </p>
          ))}
        </Card>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <Card className="space-y-2">
          <h2 className="text-xl font-semibold">Checklist zilnic</h2>
          <p className="text-sm text-slate-700">• Verifică raportările noi și statusul noutăților.</p>
          <p className="text-sm text-slate-700">• Confirmă că thread-urile pinned de welcome există pe orașe.</p>
          <p className="text-sm text-slate-700">• Verifică dacă există spike la mesaje sau spam auto-flag.</p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-xl font-semibold">Escaladare</h2>
          <p className="text-sm text-slate-700">
            Când apar incidente de autentificare, 500-uri sau probleme de date, trimite către super admin:
          </p>
          <p className="text-sm text-slate-700">
            • data/ora incidentului • ruta afectată • pași reproducere • mesaj eroare exact.
          </p>
          <Link href="/super-admin" className="text-sm font-semibold text-primary hover:underline">
            Deschide Super Admin Dashboard
          </Link>
        </Card>
      </section>
    </div>
  );
}
