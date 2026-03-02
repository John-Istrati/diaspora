import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";
import { Card } from "@/components/ui/card";
import { MarketplaceCreateForm } from "@/components/marketplace/marketplace-create-form";

export default async function MarketplaceCreatePage() {
  const marketplaceEnabled = process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE === "true";
  if (!marketplaceEnabled) {
    redirect("/marketplace");
  }

  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Creează anunț marketplace</h1>
        <Card>
          <p className="text-sm text-slate-600">Funcția marketplace necesită conectare Supabase.</p>
        </Card>
      </div>
    );
  }

  const user = await requireUser();
  const supabase = createClient();

  const [{ data: profile }, countriesRes, citiesRes, eligibility] = await Promise.all([
    supabase.from("profiles").select("country_id,city_id").eq("id", user.id).maybeSingle(),
    supabase.from("countries").select("id,name").order("name"),
    supabase.from("cities").select("id,country_id,name").order("name"),
    supabase.rpc("can_publish_marketplace", { input_user: user.id })
  ]);

  if (eligibility.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Creează anunț marketplace</h1>
        <Card>
          <p className="text-sm text-ruby">{eligibility.error.message}</p>
        </Card>
      </div>
    );
  }

  if (!eligibility.data) {
    redirect("/marketplace");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold">Creează anunț marketplace</h1>
        <p className="text-sm text-slate-600">Flow: draft → checkout Stripe (5 EUR) → review admin → publicare.</p>
      </div>

      <MarketplaceCreateForm
        countries={countriesRes.data ?? []}
        cities={citiesRes.data ?? []}
        defaultCountryId={profile?.country_id ?? null}
        defaultCityId={profile?.city_id ?? null}
      />
    </div>
  );
}
