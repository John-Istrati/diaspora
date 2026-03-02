import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { requireSuperAdmin } from "@/lib/server-helpers";

const governance = [
  "Păstrează minim 2 super admini activi și verifică lunar accesurile.",
  "Rotește cheile critice (`SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, chei AI) la interval regulat.",
  "Aplică migration-urile secvențial și validează RLS după fiecare release major.",
  "Activează marketplace doar după ce Stripe webhook + cron expiry sunt validate pe producție.",
  "Monitorizează constant dashboard-ul de monetizare înainte de activarea completă AdSense."
];

const incidentFlow = [
  "Confirmă severitatea: ce rute sunt afectate, câți utilizatori, ce procent impact.",
  "Activează mitigare: oprește cron/job-ul suspect, restricționează feature-ul problematic.",
  "Diagnostichează: Vercel logs + Supabase logs + ultimele commit-uri/migration-uri.",
  "Remediază cu patch minim și verifică manual fluxurile critice (auth, create thread, blog, chat).",
  "Publică postmortem: root cause, acțiuni preventive, owner, termen."
];

const monetization = [
  "Pageviews (7d/30d), top rute și top țări sunt baza pentru planul de ads inventory.",
  "Urmărește `ad_impression`, `ad_click`, `ad_revenue` în `monetization_events`.",
  "CTR scăzut + impressions mari indică optimizare de poziționare a sloturilor.",
  "Monitorizează marketplace: paid revenue (7d/30d), conversion draft->published, refund rate.",
  "Crește supply de conținut: autori blog aprobați + subiecte cu engagement ridicat."
];

const aiOpsPrompts = [
  "„Analizează aceste simptome și dă plan de triere în maximum 30 minute.”",
  "„Avem CTR slab pe blog. Propune experimente A/B de layout și plasare slot.”",
  "„Dă checklist hardening pentru auth + recovery + rate limit.”",
  "„Propune query-uri SQL pentru a detecta devieri de engagement săptămânal.”"
];

export default async function SuperAdminInstructionsPage() {
  if (!hasSupabaseEnv()) {
    return <div className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">Demo Mode.</div>;
  }

  await requireSuperAdmin();

  return (
    <div className="sa-shell space-y-6">
      <section className="sa-hero">
        <div className="sa-grid-lines" />
        <p className="sa-eyebrow">Runbook executiv</p>
        <h1 className="mt-2 text-4xl font-semibold text-slate-100">Instrucțiuni Super Admin</h1>
        <p className="mt-3 max-w-3xl text-sm text-slate-300">
          Ghid operațional pentru guvernanță, incident response și monetizare bazată pe date reale.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/super-admin" className="sa-btn-primary">
            Înapoi la dashboard
          </Link>
          <Link href="/admin/instructiuni" className="sa-btn-secondary">
            Instrucțiuni admin
          </Link>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="sa-panel space-y-2">
          <h2 className="text-lg font-semibold text-orange-200">Guvernanță</h2>
          {governance.map((item) => (
            <p key={item} className="text-sm text-slate-300">
              • {item}
            </p>
          ))}
        </div>

        <div className="sa-panel space-y-2">
          <h2 className="text-lg font-semibold text-orange-200">Incident Response</h2>
          {incidentFlow.map((item) => (
            <p key={item} className="text-sm text-slate-300">
              • {item}
            </p>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="sa-panel space-y-2">
          <h2 className="text-lg font-semibold text-orange-200">Monetization Ops</h2>
          {monetization.map((item) => (
            <p key={item} className="text-sm text-slate-300">
              • {item}
            </p>
          ))}
        </div>

        <div className="sa-panel space-y-2">
          <h2 className="text-lg font-semibold text-orange-200">Prompturi AI recomandate</h2>
          {aiOpsPrompts.map((item) => (
            <p key={item} className="text-sm text-slate-300">
              • {item}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
