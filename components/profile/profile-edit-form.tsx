"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateProfileAction } from "@/app/actions/profile";
import type { City, Country, Profile } from "@/types/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type ProfileEditFormProps = {
  profile: Profile;
  countries: Country[];
  cities: City[];
};

export function ProfileEditForm({ profile, countries, cities }: ProfileEditFormProps) {
  const [isPending, startTransition] = useTransition();
  const [countryId, setCountryId] = useState<number>(profile.country_id ?? countries[0]?.id ?? 0);

  const filteredCities = useMemo(
    () => cities.filter((city) => city.country_id === countryId),
    [countryId, cities]
  );

  return (
    <form
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      action={(formData) =>
        startTransition(async () => {
          const result = await updateProfileAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <div>
        <label className="mb-1 block text-sm font-medium">Nume afișat</label>
        <Input name="display_name" defaultValue={profile.display_name} required maxLength={40} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Bio</label>
        <Textarea name="bio" defaultValue={profile.bio ?? ""} rows={3} maxLength={350} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">URL poză profil</label>
        <Input
          name="avatar_url"
          defaultValue={profile.avatar_url ?? ""}
          placeholder="https://..."
          maxLength={500}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Țară</label>
          <Select
            name="country_id"
            value={countryId}
            onChange={(event) => setCountryId(Number(event.target.value))}
          >
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Oraș</label>
          <Select name="city_id" defaultValue={String(profile.city_id ?? "") || undefined}>
            <option value="">Selectează orașul</option>
            {filteredCities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Limbi (separate prin virgulă)</label>
        <Input name="languages" defaultValue={profile.languages?.join(", ") || "Română"} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Recovery email</label>
          <Input
            name="recovery_email"
            type="email"
            defaultValue={profile.recovery_email ?? ""}
            placeholder="backup@email.com"
            maxLength={150}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Recovery telefon</label>
          <Input
            name="recovery_phone"
            defaultValue={profile.recovery_phone ?? ""}
            placeholder="+49 123 456 789"
            maxLength={24}
          />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Aceste date sunt folosite pentru fluxul de recuperare cont dacă uiți parola.
      </p>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Se salvează..." : "Salvează profil"}
      </Button>
    </form>
  );
}
