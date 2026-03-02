import Link from "next/link";
import { notFound } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_STATUS_LABEL
} from "@/lib/marketplace/constants";
import { MarketplaceCheckoutButton } from "@/components/marketplace/marketplace-checkout-button";
import { MarketplaceImageUpload } from "@/components/marketplace/marketplace-image-upload";
import { MarketplaceReportMenu } from "@/components/marketplace/marketplace-report-menu";
import {
  ApproveMarketplaceButton,
  RejectMarketplaceForm,
  RemoveMarketplaceButton
} from "@/components/marketplace/marketplace-admin-actions";
import { MessageUserButton } from "@/components/chat/message-user-button";

type MarketplaceListingPageProps = {
  params: { listingId: string };
  searchParams: { checkout?: string };
};

type ListingRow = {
  id: number;
  author_id: string;
  author_display_name: string;
  author_is_verified: boolean;
  country_name: string;
  city_name: string;
  category: string;
  title: string;
  description_html: string;
  price_amount_cents: number;
  price_currency: string;
  contact_phone: string | null;
  status: string;
  moderation_reason: string | null;
  approved_at: string | null;
  expires_at: string | null;
  created_at: string;
  latest_payment_status: string | null;
};

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

function categoryLabel(key: string) {
  return MARKETPLACE_CATEGORIES.find((item) => item.key === key)?.label ?? key;
}

export default async function MarketplaceListingPage({
  params,
  searchParams
}: MarketplaceListingPageProps) {
  const marketplaceEnabled = process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE === "true";
  if (!marketplaceEnabled) notFound();

  const listingId = Number(params.listingId);
  if (!listingId) notFound();

  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Marketplace</h1>
        <Card>
          <p className="text-sm text-slate-600">Conținutul marketplace este disponibil după conectarea Supabase.</p>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const [
    {
      data: { user }
    },
    listingRes
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("marketplace_listing_overview")
      .select(
        "id,author_id,author_display_name,author_is_verified,country_name,city_name,category,title,description_html,price_amount_cents,price_currency,contact_phone,status,moderation_reason,approved_at,expires_at,created_at,latest_payment_status"
      )
      .eq("id", listingId)
      .maybeSingle()
  ]);

  if (listingRes.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Marketplace</h1>
        <Card>
          <p className="text-sm text-ruby">{listingRes.error.message}</p>
        </Card>
      </div>
    );
  }

  const listing = listingRes.data as ListingRow | null;
  if (!listing) notFound();

  const [{ data: profile }, imagesRes] = await Promise.all([
    user ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase
      .from("marketplace_listing_images")
      .select("id,image_url,position")
      .eq("listing_id", listingId)
      .order("position", { ascending: true })
  ]);

  const isOwner = user?.id === listing.author_id;
  const isAdmin = profile?.role === "admin" || profile?.role === "super_admin";
  const isPublishedVisible =
    listing.status === "published" && (!listing.expires_at || new Date(listing.expires_at) > new Date());

  if (!isPublishedVisible && !isOwner && !isAdmin) {
    notFound();
  }

  return (
    <div className="space-y-4">
      {searchParams.checkout === "success" ? (
        <Card className="border border-emerald-200 bg-emerald-50/80">
          <p className="text-sm font-medium text-emerald-800">
            Plata a fost confirmată. Anunțul tău este acum în review admin.
          </p>
        </Card>
      ) : null}

      {searchParams.checkout === "cancelled" ? (
        <Card className="border border-amber-200 bg-amber-50/80">
          <p className="text-sm font-medium text-amber-800">
            Checkout anulat. Poți relua publicarea când ești pregătit.
          </p>
        </Card>
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
            {categoryLabel(listing.category)}
          </span>
          <span>{listing.city_name}, {listing.country_name}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
            {MARKETPLACE_STATUS_LABEL[listing.status as keyof typeof MARKETPLACE_STATUS_LABEL]}
          </span>
        </div>

        <h1 className="text-3xl font-semibold">{listing.title}</h1>
        <p className="text-2xl font-semibold text-primary">
          {formatPrice(listing.price_amount_cents, listing.price_currency)}
        </p>

        <p className="text-xs text-slate-500">
          Publicat de {listing.author_display_name}{listing.author_is_verified ? " ✓" : ""} • {formatDate(listing.created_at)}
        </p>

        <article
          className="prose max-w-none prose-slate prose-img:rounded-xl prose-img:border prose-img:border-slate-200"
          dangerouslySetInnerHTML={{ __html: listing.description_html }}
        />

        {imagesRes.data?.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {imagesRes.data.map((image) => (
              <img
                key={image.id}
                src={image.image_url}
                alt={listing.title}
                className="h-48 w-full rounded-xl border border-slate-200 object-cover"
                loading="lazy"
              />
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {user && !isOwner && isPublishedVisible ? <MessageUserButton targetUserId={listing.author_id} /> : null}
          {user && !isOwner && isPublishedVisible ? <MarketplaceReportMenu listingId={listing.id} /> : null}
          <Link href="/marketplace" className="text-sm font-semibold text-primary hover:underline">
            Înapoi la marketplace
          </Link>
        </div>
      </Card>

      {(isOwner || isAdmin) && listing.contact_phone ? (
        <Card>
          <p className="text-sm text-slate-700">Telefon contact: <span className="font-semibold">{listing.contact_phone}</span></p>
        </Card>
      ) : null}

      {isOwner ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Panel autor</h2>
          <p className="text-sm text-slate-600">
            Status curent: {MARKETPLACE_STATUS_LABEL[listing.status as keyof typeof MARKETPLACE_STATUS_LABEL]}
            {listing.latest_payment_status ? ` • plată: ${listing.latest_payment_status}` : ""}
          </p>

          {listing.status === "draft" || listing.status === "rejected" || listing.status === "expired" ? (
            <div className="space-y-2">
              <MarketplaceCheckoutButton listingId={listing.id} />
              <MarketplaceImageUpload listingId={listing.id} />
            </div>
          ) : null}

          {listing.status === "payment_pending" ? (
            <p className="text-sm text-amber-700">Așteptăm confirmarea plății Stripe.</p>
          ) : null}

          {listing.status === "under_review" ? (
            <p className="text-sm text-slate-700">Anunțul este în review admin. Vei primi răspuns după moderare.</p>
          ) : null}

          {listing.status === "published" ? (
            <p className="text-sm text-emerald-700">Anunț publicat. Expiră la: {listing.expires_at ? formatDate(listing.expires_at) : "-"}</p>
          ) : null}

          {listing.status === "rejected" && listing.moderation_reason ? (
            <p className="rounded-xl border border-ruby/20 bg-ruby/5 p-3 text-sm text-ruby">
              Motiv respingere: {listing.moderation_reason}
            </p>
          ) : null}
        </Card>
      ) : null}

      {isAdmin ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Panel moderare</h2>
          <div className="flex flex-wrap gap-2">
            {listing.status === "under_review" ? <ApproveMarketplaceButton listingId={listing.id} /> : null}
            {listing.status === "under_review" || listing.status === "payment_pending" ? (
              <RejectMarketplaceForm listingId={listing.id} />
            ) : null}
            <RemoveMarketplaceButton listingId={listing.id} />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
