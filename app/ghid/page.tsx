import Link from "next/link";
import { Card } from "@/components/ui/card";

const steps = [
  {
    title: "1) Creează cont și completează profilul",
    body: "Intră la Înregistrare, confirmă emailul și setează orașul în care locuiești acum."
  },
  {
    title: "2) Alege contextul corect",
    body: "Pe pagina principală selectează „Sunt în” și „Am nevoie de info despre” pentru rezultate relevante."
  },
  {
    title: "3) Intră în oraș și caută întâi",
    body: "Folosește filtrele pe categorie și căutarea după titlu înainte să creezi un thread nou."
  },
  {
    title: "4) Creează un thread bun",
    body: "Scrie titlu clar, context scurt, ce ai încercat deja și ce răspuns concret cauți."
  },
  {
    title: "5) Participă în comunitate",
    body: "Răspunde la comentarii, folosește Like/Report responsabil și păstrează discuțiile utile."
  },
  {
    title: "6) Folosește Inbox pentru discuții private",
    body: "Dacă ai nevoie de follow-up 1:1, apasă Mesaj din profil sau din thread."
  }
];

export default function GuidePage() {
  return (
    <div className="space-y-6">
      <section className="dh-glass rounded-3xl p-6 md:p-8">
        <p className="dh-subtle-label">Onboarding rapid</p>
        <h1 className="mt-2 text-4xl font-semibold">Cum folosești Diaspora Hub</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          Ghid scurt pentru noii membri, ca să găsești rapid informații utile și să contribui eficient în comunitate.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/explore"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Începe cu Explorează
          </Link>
          <Link
            href="/noutati"
            className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40"
          >
            Vezi Noutăți
          </Link>
        </div>
      </section>

      <section className="grid gap-3">
        {steps.map((step) => (
          <Card key={step.title} className="space-y-2">
            <h2 className="text-xl font-semibold">{step.title}</h2>
            <p className="text-sm text-slate-700">{step.body}</p>
          </Card>
        ))}
      </section>

      <section>
        <Card className="space-y-2">
          <h2 className="text-xl font-semibold">Reguli scurte</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Fără spam, fără limbaj abuziv, fără informații false intenționate.</li>
            <li>Nu publica date personale sensibile în thread-uri publice.</li>
            <li>Dacă vezi probleme, folosește butonul Raportează.</li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
