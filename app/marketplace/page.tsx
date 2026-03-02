import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { MARKETPLACE_CATEGORIES, MARKETPLACE_STATUS_LABEL } from "@/lib/marketplace/constants";
import { MarketplaceFilters } from "@/components/marketplace/marketplace-filters";

type MarketplacePageProps = {
  searchParams: {
    q?: string;
    countryId?: string;
    cityId?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
  };
};

type MarketplaceRow = {
  id: number;
  author_id: string;
  author_display_name: string;
  author_is_verified: boolean;
  country_id: number;
  country_name: string;
  city_id: number;
  city_name: string;
  category: string;
  title: string;
  description_html: string;
  price_amount_cents: number;
  price_currency: string;
  status: string;
  expires_at: string | null;
  created_at: string;
  image_count: number;
};

function toPlainSnippet(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function categoryLabel(key: string) {
  return MARKETPLACE_CATEGORIES.find((item) => item.key === key)?.label ?? key;
}

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function MarketplacePage({ searchParams }: MarketplacePageProps) {
  const marketplaceEnabled = process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE === "true";
  if (!marketplaceEnabled) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Marketplace</h1>
        <Card>
          <p className="text-sm text-slate-600">
            Marketplace este dezactivat momentan. Activează `NEXT_PUBLIC_ENABLE_MARKETPLACE=true`.
          </p>
        </Card>
      </div>
    );
  }

  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Marketplace</h1>
        <Card>
          <p className="text-sm text-slate-600">Marketplace este disponibil după conectarea Supabase.</p>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const [{ data: profile }, countriesRes, citiesRes] = await Promise.all([
    user ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("countries").select("id,name").order("name"),
    supabase.from("cities").select("id,country_id,name").order("name")
  ]);

  const q = String(searchParams.q ?? "").trim();
  const countryId = Number(searchParams.countryId ?? 0) || 0;
  const cityId = Number(searchParams.cityId ?? 0) || 0;
  const category = String(searchParams.category ?? "").trim();
  const minPrice = Number(searchParams.minPrice ?? 0) || 0;
  const maxPrice = Number(searchParams.maxPrice ?? 0) || 0;
  const sort = ["recent", "price_asc", "price_desc"].includes(String(searchParams.sort ?? ""))
    ? String(searchParams.sort)
    : "recent";

  let query = supabase
    .from("marketplace_listing_overview")
    .select(
      "id,author_id,author_display_name,author_is_verified,country_id,country_name,city_id,city_name,category,title,description_html,price_amount_cents,price_currency,status,expires_at,created_at,image_count"
    )
    .eq("status", "published");

  if (q) query = query.ilike("title", `%${q}%`);
  if (countryId) query = query.eq("country_id", countryId);
  if (cityId) query = query.eq("city_id", cityId);
  if (category) query = query.eq("category", category);
  if (minPrice > 0) query = query.gte("price_amount_cents", Math.round(minPrice * 100));
  if (maxPrice > 0) query = query.lte("price_amount_cents", Math.round(maxPrice * 100));

  if (sort === "price_asc") {
    query = query.order("price_amount_cents", { ascending: true }).order("created_at", { ascending: false });
  } else if (sort === "price_desc") {
    query = query.order("price_amount_cents", { ascending: false }).order("created_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const [listingsRes, myListingsRes] = await Promise.all([
    query.limit(120),
    user
      ? supabase
          .from("marketplace_listings")
          .select("id,title,status,updated_at")
          .eq("author_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: null as Array<{ id: number; title: string; status: string; updated_at: string }> | null })
  ]);

  if (listingsRes.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Marketplace</h1>
        <Card>
          <p className="text-sm text-ruby">Setup incomplet: rulează migrările marketplace (009, 010). ({listingsRes.error.message})</p>
        </Card>
      </div>
    );
  }

  const listings = (listingsRes.data ?? []) as MarketplaceRow[];

  return (
    <div className="space-y-5">
      <section className="dh-glass rounded-3xl p-6">
        <p className="dh-subtle-label">Anunțuri locale pentru comunitate</p>
        <h1 className="mt-2 text-4xl font-semibold">Marketplace</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Publicare anunț cu taxă fixă 5 EUR, review admin și refund integral la respingere.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {user ? (
            <Link
              href="/marketplace/create"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Creează anunț
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Intră în cont pentru publicare
            </Link>
          )}
          {profile?.role === "admin" || profile?.role === "super_admin" ? (
            <Link
              href="/admin/marketplace"
              className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Queue moderare marketplace
            </Link>
          ) : null}
        </div>
      </section>

      <MarketplaceFilters
        countries={countriesRes.data ?? []}
        cities={citiesRes.data ?? []}
        defaultQuery={q}
        defaultCountryId={countryId}
        defaultCityId={cityId}
        defaultCategory={category}
        defaultMinPrice={searchParams.minPrice ?? ""}
        defaultMaxPrice={searchParams.maxPrice ?? ""}
        defaultSort={sort}
      />

      {myListingsRes.data?.length ? (
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">Anunțurile mele</h2>
          <div className="space-y-2">
            {myListingsRes.data.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {MARKETPLACE_STATUS_LABEL[item.status as keyof typeof MARKETPLACE_STATUS_LABEL]} • actualizat {formatDate(item.updated_at)}
                  </p>
                </div>
                <Link href={`/marketplace/${item.id}`} className="text-sm font-semibold text-primary hover:underline">
                  Deschide
                </Link>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <section className="grid gap-3">
        {listings.map((listing) => (
          <Card key={listing.id} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">{categoryLabel(listing.category)}</span>
              <span>{listing.city_name}, {listing.country_name}</span>
              <span>{listing.image_count} imagini</span>
            </div>

            <Link href={`/marketplace/${listing.id}`} className="block text-2xl font-semibold text-slate-900 hover:text-primary">
              {listing.title}
            </Link>

            <p className="line-clamp-3 text-sm text-slate-700">{toPlainSnippet(listing.description_html)}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="font-semibold text-ink">{formatPrice(listing.price_amount_cents, listing.price_currency)}</p>
              <p className="text-xs text-slate-500">
                {listing.author_display_name}{listing.author_is_verified ? " ✓" : ""} • {formatDate(listing.created_at)}
              </p>
            </div>
          </Card>
        ))}

        {!listings.length ? (
          <Card>
            <p className="text-slate-600">Nu există anunțuri pentru filtrele selectate.</p>
          </Card>
        ) : null}
      </section>
    </div>
  );
}
