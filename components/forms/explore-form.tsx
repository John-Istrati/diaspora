"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { City, Country } from "@/types/db";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

type ExploreFormProps = {
  countries: Country[];
  cities: City[];
  defaultCountryId?: number;
  defaultCityId?: number;
  defaultInterestCountryId?: number;
};

export function ExploreForm({
  countries,
  cities,
  defaultCountryId,
  defaultCityId,
  defaultInterestCountryId
}: ExploreFormProps) {
  const router = useRouter();
  const [countryId, setCountryId] = useState<number>(defaultCountryId ?? countries[0]?.id ?? 0);
  const [cityId, setCityId] = useState<number>(defaultCityId ?? 0);
  const [interestCountryId, setInterestCountryId] = useState<number>(
    defaultInterestCountryId ?? countries[0]?.id ?? 0
  );

  const filteredCities = useMemo(
    () => cities.filter((city) => city.country_id === countryId),
    [cities, countryId]
  );

  useEffect(() => {
    if (!filteredCities.find((city) => city.id === cityId)) {
      setCityId(filteredCities[0]?.id ?? 0);
    }
  }, [filteredCities, cityId]);

  return (
    <form
      className="grid gap-4 rounded-2xl border border-white/80 bg-white/75 p-4 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.45)] md:grid-cols-3"
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams({
          countryId: String(countryId),
          cityId: String(cityId || filteredCities[0]?.id || ""),
          interestCountryId: String(interestCountryId)
        });
        router.push(`/explore?${params.toString()}`);
      }}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-[0.09em] text-slate-500">Sunt în (țară)</label>
        <Select
          value={countryId}
          onChange={(event) => {
            const nextCountryId = Number(event.target.value);
            setCountryId(nextCountryId);
            const nextCity = cities.find((city) => city.country_id === nextCountryId);
            setCityId(nextCity?.id ?? 0);
          }}
        >
          {countries.map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-[0.09em] text-slate-500">Sunt în (oraș)</label>
        <Select value={cityId} onChange={(event) => setCityId(Number(event.target.value))}>
          {filteredCities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-[0.09em] text-slate-500">
          Am nevoie de info despre
        </label>
        <Select value={interestCountryId} onChange={(event) => setInterestCountryId(Number(event.target.value))}>
          {countries.map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="md:col-span-3 md:pt-1">
        <Button className="w-full" type="submit">
          Explorează
        </Button>
      </div>
    </form>
  );
}
