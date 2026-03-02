"use client";

import { useMemo, useState } from "react";
import { BLOG_SUBJECTS } from "@/lib/blog/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Country = { id: number; name: string };
type City = { id: number; country_id: number; name: string };

type BlogFiltersProps = {
  countries: Country[];
  cities: City[];
  defaultCountryId?: number;
  defaultCityId?: number;
  defaultSubject?: string;
  defaultSort?: string;
  defaultQuery?: string;
};

export function BlogFilters({
  countries,
  cities,
  defaultCountryId = 0,
  defaultCityId = 0,
  defaultSubject = "",
  defaultSort = "recent",
  defaultQuery = ""
}: BlogFiltersProps) {
  const [countryId, setCountryId] = useState<number>(defaultCountryId);
  const [cityId, setCityId] = useState<number>(defaultCityId);

  const filteredCities = useMemo(
    () => (countryId ? cities.filter((city) => city.country_id === countryId) : cities),
    [cities, countryId]
  );

  return (
    <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-5">
      <Input name="q" placeholder="Caută în titlu..." defaultValue={defaultQuery} />
      <Select
        name="countryId"
        value={countryId ? String(countryId) : ""}
        onChange={(event) => {
          const nextCountry = Number(event.target.value) || 0;
          setCountryId(nextCountry);
          if (nextCountry && cityId) {
            const city = cities.find((item) => item.id === cityId);
            if (!city || city.country_id !== nextCountry) setCityId(0);
          }
        }}
      >
        <option value="">Toate țările</option>
        {countries.map((country) => (
          <option key={country.id} value={country.id}>
            {country.name}
          </option>
        ))}
      </Select>
      <Select
        name="cityId"
        value={cityId ? String(cityId) : ""}
        onChange={(event) => setCityId(Number(event.target.value) || 0)}
      >
        <option value="">Toate orașele</option>
        {filteredCities.map((city) => (
          <option key={city.id} value={city.id}>
            {city.name}
          </option>
        ))}
      </Select>
      <Select name="subject" defaultValue={defaultSubject}>
        <option value="">Toate subiectele</option>
        {BLOG_SUBJECTS.map((subject) => (
          <option key={subject} value={subject}>
            {subject}
          </option>
        ))}
      </Select>
      <div className="flex items-center gap-2">
        <Select name="sort" defaultValue={defaultSort}>
          <option value="recent">Cele mai noi</option>
          <option value="top">Top performanță (Like-uri)</option>
        </Select>
        <Button type="submit" className="h-10 px-4">
          Filtrează
        </Button>
      </div>
    </form>
  );
}
