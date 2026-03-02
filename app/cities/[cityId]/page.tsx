import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demoCities, demoCountries, demoProfiles, demoThreads } from "@/lib/demo-data";
import { hasSupabaseEnv } from "@/lib/env";
import { CATEGORIES } from "@/lib/constants";
import { Card } from "@/components/ui/card";
import { CreateThreadForm } from "@/components/threads/create-thread-form";
import { formatDate } from "@/lib/utils";

type CityPageProps = {
  params: { cityId: string };
  searchParams: {
    interestCountryId?: string;
    category?: string;
    q?: string;
  };
};

type CityCountryRelation = { id: number; name: string } | Array<{ id: number; name: string }> | null;

export default async function CityPage({ params, searchParams }: CityPageProps) {
  const cityId = Number(params.cityId);
  const selectedCategory = searchParams.category ?? "all";
  const searchQuery = searchParams.q?.trim() ?? "";

  if (!cityId) notFound();

  if (!hasSupabaseEnv()) {
    const city = demoCities.find((item) => item.id === cityId);
    if (!city) notFound();
    const country = demoCountries.find((item) => item.id === city.country_id);
    const interestCountryId = Number(searchParams.interestCountryId ?? demoCountries[0]?.id ?? city.country_id);
    const interestCountry = demoCountries.find((item) => item.id === interestCountryId);

    let threads = demoThreads.filter(
      (thread) =>
        thread.location_city_id === cityId &&
        thread.interest_country_id === interestCountryId &&
        thread.status !== "removed"
    );
    if (selectedCategory !== "all") {
      threads = threads.filter((thread) => thread.category === selectedCategory);
    }
    if (searchQuery) {
      threads = threads.filter((thread) => thread.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">
            {city.name}, {country?.name}
          </h1>
          <p className="text-sm text-slate-600">
            Demo Mode: thread-uri locale pentru întrebări despre {interestCountry?.name ?? "țara de interes"}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/cities/${cityId}?interestCountryId=${interestCountryId}`} className={`rounded-full px-3 py-1 text-sm ${selectedCategory === "all" ? "bg-primary text-white" : "bg-white"} border border-slate-200`}>Toate</Link>
          {CATEGORIES.map((category) => (
            <Link key={category.key} href={`/cities/${cityId}?interestCountryId=${interestCountryId}&category=${category.key}`} className={`rounded-full px-3 py-1 text-sm ${selectedCategory === category.key ? "bg-primary text-white" : "bg-white"} border border-slate-200`}>
              {category.label}
            </Link>
          ))}
        </div>

        <Card>
          <p className="text-sm text-slate-600">Crearea de thread-uri este disponibilă după conectarea Supabase.</p>
        </Card>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-28">
            <Card className="space-y-2">
              <p className="text-sm font-semibold text-slate-800">Creează thread</p>
              <p className="text-sm text-slate-600">
                Intră în cont pentru a deschide un thread nou.
              </p>
            </Card>
          </aside>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Discuții existente</h2>
              <span className="text-xs text-slate-500">{threads.length} thread-uri</span>
            </div>

            {threads.map((thread) => (
              <Card key={thread.id} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="rounded-full bg-slate-100 px-2 py-1">{thread.category}</span>
                  <span>de {demoProfiles.find((p) => p.id === thread.author_id)?.display_name ?? "Utilizator"}</span>
                  <span>creat: {formatDate(thread.created_at)}</span>
                </div>
                <Link href={`/threads/${thread.id}`} className="text-lg font-semibold text-slate-900 hover:text-primary">
                  {thread.title}
                </Link>
                <div className="flex gap-4 text-sm text-slate-600">
                  <span>Răspunsuri: {thread.replies_count}</span>
                  <span>Ultima activitate: {formatDate(thread.last_activity_at)}</span>
                </div>
              </Card>
            ))}
            {!threads.length && (
              <Card>
                <p className="text-slate-600">Nu există discuții încă. Fii primul.</p>
              </Card>
            )}
          </section>
        </div>
      </div>
    );
  }

  const supabase = createClient();

  const [
    {
      data: { user }
    },
    { data: city, error: cityError },
    { data: countries, error: countriesError }
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("cities")
      .select("id,name,country_id,countries!cities_country_id_fkey(id,name)")
      .eq("id", cityId)
      .maybeSingle(),
    supabase.from("countries").select("id,name,code").order("name")
  ]);

  const setupError = cityError?.message ?? countriesError?.message ?? null;
  if (setupError) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Oraș</h1>
        <Card className="space-y-2">
          <p className="text-sm font-medium text-ruby">Nu am putut încărca datele orașului.</p>
          <p className="text-sm text-slate-700">
            Verifică dacă migrarea SQL este completă și apoi reîncarcă pagina.
          </p>
          <p className="text-xs text-slate-500">Detaliu tehnic: {setupError}</p>
        </Card>
      </div>
    );
  }

  if (!city) notFound();

  const requestedInterestCountryId = Number(searchParams.interestCountryId ?? 0);
  const interestCountryId = Number.isFinite(requestedInterestCountryId) && requestedInterestCountryId > 0
    ? requestedInterestCountryId
    : Number(countries?.[0]?.id ?? city.country_id);

  let threadQuery = supabase
    .from("thread_overview")
    .select(
      "id,title,category,author_id,author_display_name,created_at,last_activity_at,replies_count,interest_country_id,status,is_pinned"
    )
    .eq("location_city_id", cityId)
    .neq("status", "removed")
    .eq("interest_country_id", interestCountryId)
    .order("is_pinned", { ascending: false })
    .order("last_activity_at", { ascending: false });

  if (selectedCategory !== "all") {
    threadQuery = threadQuery.eq("category", selectedCategory);
  }

  if (searchQuery) {
    threadQuery = threadQuery.ilike("title", `%${searchQuery}%`);
  }

  const { data: threads, error: threadsError } = await threadQuery;
  if (threadsError) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Oraș</h1>
        <Card className="space-y-2">
          <p className="text-sm font-medium text-ruby">Nu am putut încărca thread-urile.</p>
          <p className="text-sm text-slate-700">
            Reîncarcă pagina sau verifică view-ul `thread_overview` în Supabase.
          </p>
          <p className="text-xs text-slate-500">Detaliu tehnic: {threadsError.message}</p>
        </Card>
      </div>
    );
  }

  const interestCountry = countries?.find((country) => country.id === interestCountryId);
  const cityCountry = city.countries as CityCountryRelation;
  const cityCountryName = Array.isArray(cityCountry) ? cityCountry[0]?.name : cityCountry?.name;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          {city.name}, {cityCountryName}
        </h1>
        <p className="text-sm text-slate-600">
          Thread-uri locale pentru întrebări despre {interestCountry?.name ?? "țara de interes"}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/cities/${cityId}?interestCountryId=${interestCountryId}`}
          className={`rounded-full px-3 py-1 text-sm ${
            selectedCategory === "all" ? "bg-primary text-white" : "bg-white"
          } border border-slate-200`}
        >
          Toate
        </Link>
        {CATEGORIES.map((category) => (
          <Link
            key={category.key}
            href={`/cities/${cityId}?interestCountryId=${interestCountryId}&category=${category.key}`}
            className={`rounded-full px-3 py-1 text-sm ${
              selectedCategory === category.key ? "bg-primary text-white" : "bg-white"
            } border border-slate-200`}
          >
            {category.label}
          </Link>
        ))}
      </div>

      <form className="max-w-md">
        <input type="hidden" name="interestCountryId" value={interestCountryId} />
        {selectedCategory !== "all" ? <input type="hidden" name="category" value={selectedCategory} /> : null}
        <input
          name="q"
          defaultValue={searchQuery}
          placeholder="Caută după titlu..."
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </form>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)]">
        <aside className="space-y-3 lg:sticky lg:top-28">
          {user ? (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Creează thread</h2>
              <CreateThreadForm
                locationCountryId={city.country_id}
                locationCityId={city.id}
                countries={countries ?? []}
                defaultInterestCountryId={interestCountryId}
              />
            </section>
          ) : (
            <Card>
              <p className="text-sm text-slate-600">
                Pentru a crea un thread, intră în cont.{" "}
                <Link href="/auth/login" className="text-primary">
                  Autentificare
                </Link>
              </p>
            </Card>
          )}

          <Card className="space-y-1.5">
            <p className="text-sm font-semibold text-slate-800">Navigare rapidă</p>
            <p className="text-sm text-slate-600">
              Filtrează pe categorii, apoi deschide thread-ul în coloana din dreapta.
            </p>
          </Card>
        </aside>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Discuții existente</h2>
            <span className="text-xs text-slate-500">{threads?.length ?? 0} thread-uri</span>
          </div>

          {threads?.map((thread) => (
            <Card key={thread.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="rounded-full bg-slate-100 px-2 py-1">{thread.category}</span>
                {thread.status === "locked" ? <span className="rounded-full bg-amber-100 px-2 py-1">blocat</span> : null}
                <span>de {thread.author_display_name}</span>
                <span>creat: {formatDate(thread.created_at)}</span>
              </div>
              <Link href={`/threads/${thread.id}`} className="text-lg font-semibold text-slate-900 hover:text-primary">
                {thread.title}
              </Link>
              <div className="flex gap-4 text-sm text-slate-600">
                <span>Răspunsuri: {thread.replies_count}</span>
                <span>Ultima activitate: {formatDate(thread.last_activity_at)}</span>
              </div>
            </Card>
          ))}

          {!threads?.length && (
            <Card>
              <p className="text-slate-600">Nu există discuții încă. Fii primul.</p>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}
