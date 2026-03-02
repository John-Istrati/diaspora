import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { demoCities, demoCountries, demoDirectory } from "@/lib/demo-data";
import { ExploreForm } from "@/components/forms/explore-form";
import { CityDirectory } from "@/components/threads/city-directory";
import type { DirectoryRow } from "@/components/threads/city-directory";
import { Card } from "@/components/ui/card";

export default async function HomePage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-10">
        <section className="dh-glass relative overflow-hidden rounded-3xl border border-white/70 p-6 md:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-44 w-44 translate-x-1/3 -translate-y-1/3 rounded-full bg-ruby/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 h-44 w-44 -translate-x-1/3 translate-y-1/3 rounded-full bg-primary/10 blur-3xl" />
          <p className="dh-subtle-label text-center">Comunitate românească globală</p>
          <h1 className="mt-3 text-center text-4xl font-bold tracking-tight md:text-5xl">Diaspora Hub</h1>
          <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
            Rulezi aplicația în Demo Mode (fără conectare Supabase). Poți evalua flow-ul UI și navigarea.
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              href="/ghid"
              className="rounded-full border border-slate-300/80 bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40 hover:text-primary"
            >
              Cum folosești platforma
            </Link>
          </div>
          <div className="mx-auto mt-6 max-w-4xl text-left">
            <ExploreForm countries={demoCountries} cities={demoCities} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold">Directory Țări → Orașe</h2>
            <span className="rounded-full bg-accent/20 px-3 py-1 text-xs font-semibold text-amber-800">
              Date demo
            </span>
          </div>
          <CityDirectory rows={demoDirectory} />
        </section>
      </div>
    );
  }

  const supabase = createClient();

  const [countriesQuery, citiesQuery, directoryQuery] = await Promise.all([
    supabase.from("countries").select("id,name,code").order("name"),
    supabase.from("cities").select("id,country_id,name,lat,lng").order("name"),
    supabase
      .from("city_directory_stats")
      .select("city_id,city_name,country_name,registered_users_count,active_threads_30d_count,latest_activity_at")
      .order("country_name")
      .order("city_name")
  ]);

  const countries = countriesQuery.data ?? [];
  const cities = citiesQuery.data ?? [];
  const directory = (directoryQuery.data ?? []) as DirectoryRow[];
  const setupError =
    countriesQuery.error?.message || citiesQuery.error?.message || directoryQuery.error?.message;

  if (setupError) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Diaspora Hub</h1>
        <Card className="space-y-3">
          <p className="font-medium text-ruby">Baza de date nu este inițializată complet.</p>
          <p className="text-sm text-slate-700">
            Rulează în Supabase SQL Editor, în ordine: `202603010001_init.sql`, `202603010002_admin_welcome_seed.sql`,
            apoi `seed.sql`.
          </p>
          <p className="text-xs text-slate-500">Detaliu tehnic: {setupError}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section className="dh-glass relative overflow-hidden rounded-3xl border border-white/70 p-6 md:p-10">
        <div className="pointer-events-none absolute right-0 top-0 h-44 w-44 translate-x-1/3 -translate-y-1/3 rounded-full bg-ruby/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-44 w-44 -translate-x-1/3 translate-y-1/3 rounded-full bg-primary/10 blur-3xl" />
        <p className="dh-subtle-label text-center">Ajutor local, în limba română</p>
        <h1 className="mt-3 text-center text-4xl font-bold tracking-tight md:text-5xl">Diaspora Hub</h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
          Forum geo-based pentru comunitățile românești din diaspora. Găsește răspunsuri locale și conectează-te
          în privat cu oameni din orașele relevante.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href="/ghid"
            className="rounded-full border border-slate-300/80 bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40 hover:text-primary"
          >
            Cum folosești platforma
          </Link>
        </div>
        <div className="mx-auto mt-6 max-w-4xl text-left">
          <ExploreForm countries={countries} cities={cities} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Directory Țări → Orașe</h2>
        <CityDirectory rows={directory} />
      </section>
    </div>
  );
}
