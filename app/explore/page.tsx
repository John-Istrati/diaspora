import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { demoCities, demoCountries, demoDirectory } from "@/lib/demo-data";
import { ExploreForm } from "@/components/forms/explore-form";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type ExplorePageProps = {
  searchParams: {
    countryId?: string;
    cityId?: string;
    interestCountryId?: string;
  };
};

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  if (!hasSupabaseEnv()) {
    const selectedCountryId = Number(searchParams.countryId ?? demoCountries[0]?.id ?? 0);
    const selectedInterestCountryId = Number(searchParams.interestCountryId ?? demoCountries[0]?.id ?? 0);
    const exploreRows = demoDirectory.filter((row) => row.country_id === selectedCountryId);
    const selectedCountry = demoCountries.find((country) => country.id === selectedCountryId);

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">Explorează</h1>
          <p className="text-sm text-slate-600">Demo Mode activ.</p>
        </div>
        <ExploreForm
          countries={demoCountries}
          cities={demoCities}
          defaultCountryId={selectedCountryId}
          defaultInterestCountryId={selectedInterestCountryId}
        />
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {exploreRows.map((row) => (
            <Card key={row.city_id} className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-slate-500">{row.country_name}</p>
              <h2 className="text-lg font-semibold">{row.city_name}</h2>
              <p className="text-sm text-slate-600">Utilizatori: {row.registered_users_count}</p>
              <p className="text-sm text-slate-600">Thread-uri (30 zile): {row.active_threads_30d_count}</p>
              <p className="text-sm text-slate-600">Ultima activitate: {formatDate(row.latest_activity_at)}</p>
              <Link href={`/cities/${row.city_id}?interestCountryId=${selectedInterestCountryId}`} className="text-sm font-medium text-primary hover:underline">
                Intră în oraș
              </Link>
            </Card>
          ))}
        </div>
        {!exploreRows.length && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">
            Nu există date pentru {selectedCountry?.name ?? "țara selectată"}.
          </div>
        )}
      </div>
    );
  }

  const supabase = createClient();

  const [countriesQuery, citiesQuery] = await Promise.all([
    supabase.from("countries").select("id,name,code").order("name"),
    supabase.from("cities").select("id,country_id,name,lat,lng").order("name")
  ]);
  const countries = countriesQuery.data ?? [];
  const cities = citiesQuery.data ?? [];
  const setupError = countriesQuery.error?.message || citiesQuery.error?.message;

  if (setupError) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Explorează</h1>
        <Card>
          <p className="text-sm text-ruby">
            Setup incomplet: rulează migration + seed în Supabase. ({setupError})
          </p>
        </Card>
      </div>
    );
  }

  const selectedCountryId = Number(searchParams.countryId ?? countries[0]?.id ?? 0);
  const selectedCityId = Number(searchParams.cityId ?? 0);
  const selectedInterestCountryId = Number(searchParams.interestCountryId ?? countries[0]?.id ?? 0);

  const selectedCountry = countries?.find((country) => country.id === selectedCountryId);

  const { data: exploreRows } = await supabase
    .from("city_directory_stats")
    .select("city_id,city_name,country_name,registered_users_count,active_threads_30d_count,latest_activity_at,country_id")
    .eq("country_id", selectedCountryId)
    .order("active_threads_30d_count", { ascending: false });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Explorează</h1>
        <p className="text-sm text-slate-600">Alege locația curentă și țara de interes.</p>
      </div>

      <ExploreForm
        countries={countries ?? []}
        cities={cities ?? []}
        defaultCountryId={selectedCountryId}
        defaultCityId={selectedCityId}
        defaultInterestCountryId={selectedInterestCountryId}
      />

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {exploreRows?.map((row) => (
          <Card key={row.city_id} className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-slate-500">{row.country_name}</p>
            <h2 className="text-lg font-semibold">{row.city_name}</h2>
            <p className="text-sm text-slate-600">Utilizatori: {row.registered_users_count}</p>
            <p className="text-sm text-slate-600">Thread-uri (30 zile): {row.active_threads_30d_count}</p>
            <p className="text-sm text-slate-600">Ultima activitate: {formatDate(row.latest_activity_at)}</p>
            <Link
              href={`/cities/${row.city_id}?countryId=${selectedCountryId}&interestCountryId=${selectedInterestCountryId}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              Intră în oraș
            </Link>
          </Card>
        ))}
      </div>

      {!exploreRows?.length && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">
          Nu există date pentru {selectedCountry?.name ?? "țara selectată"}.
        </div>
      )}
    </div>
  );
}
