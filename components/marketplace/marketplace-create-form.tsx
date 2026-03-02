"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createMarketplaceListingDraftAction } from "@/app/actions/marketplace";
import { MARKETPLACE_CATEGORIES } from "@/lib/marketplace/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Country = { id: number; name: string };
type City = { id: number; country_id: number; name: string };

type Props = {
  countries: Country[];
  cities: City[];
  defaultCountryId?: number | null;
  defaultCityId?: number | null;
};

export function MarketplaceCreateForm({ countries, cities, defaultCountryId = null, defaultCityId = null }: Props) {
  const router = useRouter();
  const [selectedCountryId, setSelectedCountryId] = useState<number>(defaultCountryId ?? 0);
  const [isPending, startTransition] = useTransition();

  const cityOptions = useMemo(() => {
    if (!selectedCountryId) return cities;
    return cities.filter((city) => city.country_id === selectedCountryId);
  }, [cities, selectedCountryId]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form
        className="dh-glass space-y-3 rounded-2xl p-4"
        action={(formData) =>
          startTransition(async () => {
            const result = await createMarketplaceListingDraftAction(formData);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }

            toast.success(result.message);
            router.push(`/marketplace/${result.listingId}`);
          })
        }
      >
        <h2 className="text-xl font-semibold">Creează anunț</h2>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1">
            <span className="text-sm text-slate-600">Titlu</span>
            <Input name="title" required maxLength={180} placeholder="Ex: Apartament 2 camere în Munich" />
          </label>

          <label className="space-y-1">
            <span className="text-sm text-slate-600">Categorie</span>
            <Select name="category" required defaultValue="services">
              {MARKETPLACE_CATEGORIES.map((category) => (
                <option key={category.key} value={category.key}>
                  {category.label}
                </option>
              ))}
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-sm text-slate-600">Țara</span>
            <Select
              name="country_id"
              required
              value={selectedCountryId ? String(selectedCountryId) : ""}
              onChange={(event) => {
                const nextCountry = Number(event.target.value || 0);
                setSelectedCountryId(nextCountry);
              }}
            >
              <option value="">Selectează țara</option>
              {countries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-sm text-slate-600">Orașul</span>
            <Select name="city_id" required defaultValue={defaultCityId ? String(defaultCityId) : ""}>
              <option value="">Selectează orașul</option>
              {cityOptions.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-sm text-slate-600">Preț (€)</span>
            <Input name="price_eur" required placeholder="Ex: 120" inputMode="decimal" />
          </label>

          <label className="space-y-1">
            <span className="text-sm text-slate-600">Telefon contact (opțional)</span>
            <Input name="contact_phone" placeholder="Ex: +49 176 ..." maxLength={40} />
          </label>
        </div>

        <label className="space-y-1 block">
          <span className="text-sm text-slate-600">Descriere</span>
          <Textarea
            name="description_html"
            required
            rows={8}
            placeholder="Descrie clar ce oferi/cauți, condiții, disponibilitate, locație exactă aproximativă."
          />
        </label>

        <Button type="submit" disabled={isPending}>
          {isPending ? "Se creează draftul..." : "Salvează draft"}
        </Button>
      </form>

      <aside className="dh-glass space-y-3 rounded-2xl p-4 lg:sticky lg:top-28 lg:h-fit">
        <p className="text-xs uppercase tracking-[0.08em] text-slate-500">Publicare plătită</p>
        <h3 className="text-xl font-semibold">Taxă fixă: 5 EUR</h3>
        <p className="text-sm text-slate-600">După draft, apeși „Publică (taxă 5 EUR)” și ești redirecționat la Stripe Checkout.</p>
        <p className="text-sm text-slate-600">Anunțul intră în review admin înainte de publicare.</p>
        <p className="text-sm text-slate-600">Dacă anunțul e respins, primești refund integral automat.</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Doar conturi confirmate, mai vechi de 24h</li>
          <li>Maximum 2 drafturi noi/zi</li>
          <li>Maximum 1 checkout / 10 minute</li>
          <li>Durata publicare: 30 zile</li>
        </ul>
      </aside>
    </div>
  );
}
