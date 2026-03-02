"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createThreadAction } from "@/app/actions/threads";
import type { Country, ThreadCategory } from "@/types/db";
import { CATEGORIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type CreateThreadFormProps = {
  locationCountryId: number;
  locationCityId: number;
  countries: Country[];
  defaultInterestCountryId: number;
};

export function CreateThreadForm({
  locationCountryId,
  locationCityId,
  countries,
  defaultInterestCountryId
}: CreateThreadFormProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <form
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      action={(formData) =>
        startTransition(async () => {
          const result = await createThreadAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
          if (result.threadId) {
            router.push(`/threads/${result.threadId}`);
          } else {
            router.refresh();
          }
        })
      }
    >
      <input type="hidden" name="location_country_id" value={locationCountryId} />
      <input type="hidden" name="location_city_id" value={locationCityId} />

      <div>
        <label className="mb-1 block text-sm font-medium">Titlu</label>
        <Input name="title" required maxLength={160} placeholder="Ex: Cum obțin NIE în Spania?" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Categorie</label>
          <Select name="category" defaultValue={CATEGORIES[0].key as ThreadCategory}>
            {CATEGORIES.map((category) => (
              <option key={category.key} value={category.key}>
                {category.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Țara de interes</label>
          <Select name="interest_country_id" defaultValue={String(defaultInterestCountryId)}>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Conținut</label>
        <Textarea
          name="body"
          required
          rows={5}
          maxLength={4000}
          placeholder="Descrie ce ai încercat și ce ajutor cauți."
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Tag-uri (opțional, separate prin virgulă)</label>
        <Input name="tags" maxLength={120} placeholder="NIE, acte, relocare" />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Se publică..." : "Publică thread"}
      </Button>
    </form>
  );
}
