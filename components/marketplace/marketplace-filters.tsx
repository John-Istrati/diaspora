"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { MARKETPLACE_CATEGORIES } from "@/lib/marketplace/constants";

type Country = { id: number; name: string };
type City = { id: number; country_id: number; name: string };

type Props = {
  countries: Country[];
  cities: City[];
  defaultQuery?: string;
  defaultCountryId?: number;
  defaultCityId?: number;
  defaultCategory?: string;
  defaultMinPrice?: string;
  defaultMaxPrice?: string;
  defaultSort?: string;
};

export function MarketplaceFilters({
  countries,
  cities,
  defaultQuery = "",
  defaultCountryId = 0,
  defaultCityId = 0,
  defaultCategory = "",
  defaultMinPrice = "",
  defaultMaxPrice = "",
  defaultSort = "recent"
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const cityOptions = useMemo(() => {
    if (!defaultCountryId) return cities;
    return cities.filter((city) => city.country_id === defaultCountryId);
  }, [cities, defaultCountryId]);

  return (
    <form
      className="dh-glass grid gap-3 rounded-2xl p-4 md:grid-cols-3"
      action={(formData) => {
        const params = new URLSearchParams(searchParams?.toString() ?? "");
        const q = String(formData.get("q") ?? "").trim();
        const countryId = String(formData.get("countryId") ?? "").trim();
        const cityId = String(formData.get("cityId") ?? "").trim();
        const category = String(formData.get("category") ?? "").trim();
        const minPrice = String(formData.get("minPrice") ?? "").trim();
        const maxPrice = String(formData.get("maxPrice") ?? "").trim();
        const sort = String(formData.get("sort") ?? "recent").trim();

        for (const key of ["q", "countryId", "cityId", "category", "minPrice", "maxPrice", "sort"]) {
          params.delete(key);
        }

        if (q) params.set("q", q);
        if (countryId) params.set("countryId", countryId);
        if (cityId) params.set("cityId", cityId);
        if (category) params.set("category", category);
        if (minPrice) params.set("minPrice", minPrice);
        if (maxPrice) params.set("maxPrice", maxPrice);
        if (sort && sort !== "recent") params.set("sort", sort);

        router.push(`/marketplace?${params.toString()}`);
      }}
    >
      <Input name="q" defaultValue={defaultQuery} placeholder="Caută anunțuri..." />

      <Select name="countryId" defaultValue={defaultCountryId ? String(defaultCountryId) : ""}>
        <option value="">Toate țările</option>
        {countries.map((country) => (
          <option key={country.id} value={country.id}>
            {country.name}
          </option>
        ))}
      </Select>

      <Select name="cityId" defaultValue={defaultCityId ? String(defaultCityId) : ""}>
        <option value="">Toate orașele</option>
        {cityOptions.map((city) => (
          <option key={city.id} value={city.id}>
            {city.name}
          </option>
        ))}
      </Select>

      <Select name="category" defaultValue={defaultCategory}>
        <option value="">Toate categoriile</option>
        {MARKETPLACE_CATEGORIES.map((category) => (
          <option key={category.key} value={category.key}>
            {category.label}
          </option>
        ))}
      </Select>

      <div className="grid grid-cols-2 gap-2">
        <Input name="minPrice" defaultValue={defaultMinPrice} placeholder="Preț minim (€)" />
        <Input name="maxPrice" defaultValue={defaultMaxPrice} placeholder="Preț maxim (€)" />
      </div>

      <div className="flex items-center gap-2">
        <Select name="sort" defaultValue={defaultSort}>
          <option value="recent">Cele mai noi</option>
          <option value="price_asc">Preț crescător</option>
          <option value="price_desc">Preț descrescător</option>
        </Select>
        <Button type="submit" className="shrink-0">
          Filtrează
        </Button>
      </div>
    </form>
  );
}
