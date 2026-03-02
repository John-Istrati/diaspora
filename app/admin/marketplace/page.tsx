import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { requireAdmin } from "@/lib/server-helpers";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { MARKETPLACE_CATEGORIES, MARKETPLACE_STATUS_LABEL } from "@/lib/marketplace/constants";
import {
  ApproveMarketplaceButton,
  CloseMarketplaceReportButton,
  ExpireMarketplaceButton,
  RejectMarketplaceForm,
  RemoveMarketplaceButton
} from "@/components/marketplace/marketplace-admin-actions";

function categoryLabel(key: string) {
  return MARKETPLACE_CATEGORIES.find((item) => item.key === key)?.label ?? key;
}

function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export default async function AdminMarketplacePage() {
  const marketplaceEnabled = process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE === "true";
  if (!marketplaceEnabled) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Admin Marketplace</h1>
        <Card>Marketplace este dezactivat (`NEXT_PUBLIC_ENABLE_MARKETPLACE=false`).</Card>
      </div>
    );
  }

  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Admin Marketplace</h1>
        <Card>Demo mode: marketplace moderare necesită conectare Supabase.</Card>
      </div>
    );
  }

  await requireAdmin();
  const supabase = createClient();

  const [
    queueRes,
    reportsRes,
    openReportsCount,
    underReviewCount,
    paidCount,
    paidRevenue,
    refundedCount,
    refundedRevenue
  ] = await Promise.all([
    supabase
      .from("marketplace_listing_overview")
      .select(
        "id,title,category,author_id,author_display_name,city_name,country_name,status,latest_payment_status,created_at"
      )
      .eq("status", "under_review")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("marketplace_reports")
      .select("id,listing_id,reporter_id,reason,details,status,created_at")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("marketplace_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "open"),
    supabase
      .from("marketplace_listings")
      .select("id", { head: true, count: "exact" })
      .eq("status", "under_review"),
    supabase
      .from("marketplace_payments")
      .select("id", { head: true, count: "exact" })
      .eq("payment_status", "paid"),
    supabase
      .from("marketplace_payments")
      .select("amount_cents,currency")
      .eq("payment_status", "paid")
      .limit(5000),
    supabase
      .from("marketplace_payments")
      .select("id", { head: true, count: "exact" })
      .eq("payment_status", "refunded"),
    supabase
      .from("marketplace_payments")
      .select("amount_cents,currency")
      .eq("payment_status", "refunded")
      .limit(5000)
  ]);

  if (queueRes.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Admin Marketplace</h1>
        <Card>
          <p className="text-sm text-ruby">Setup incomplet: rulează migrările 009 + 010. ({queueRes.error.message})</p>
        </Card>
      </div>
    );
  }

  const paidTotalCents = (paidRevenue.data ?? []).reduce((sum, item) => sum + Number(item.amount_cents ?? 0), 0);
  const refundedTotalCents = (refundedRevenue.data ?? []).reduce((sum, item) => sum + Number(item.amount_cents ?? 0), 0);

  return (
    <div className="space-y-5">
      <section className="dh-glass rounded-3xl p-6">
        <p className="dh-subtle-label">Moderare marketplace</p>
        <h1 className="mt-2 text-3xl font-semibold">Admin Marketplace</h1>
        <p className="mt-2 text-sm text-slate-600">
          Review anunțuri plătite, acțiuni de moderare și monitorizare refund-uri.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/admin" className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700">
            Înapoi la Admin
          </Link>
          <ExpireMarketplaceButton />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">În review</p>
          <p className="mt-1 text-2xl font-semibold">{underReviewCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Rapoarte deschise</p>
          <p className="mt-1 text-2xl font-semibold text-ruby">{openReportsCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Plăți reușite</p>
          <p className="mt-1 text-2xl font-semibold">{paidCount.count ?? 0}</p>
          <p className="text-xs text-slate-500">{formatMoney(paidTotalCents, "EUR")}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Refund-uri</p>
          <p className="mt-1 text-2xl font-semibold">{refundedCount.count ?? 0}</p>
          <p className="text-xs text-slate-500">{formatMoney(refundedTotalCents, "EUR")}</p>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Queue anunțuri în review</h2>
        {queueRes.data?.map((listing) => (
          <Card key={listing.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">#{listing.id} {listing.title}</p>
                <p className="text-xs text-slate-500">
                  {categoryLabel(listing.category)} • {listing.city_name}, {listing.country_name} • {formatDate(listing.created_at)}
                </p>
                <p className="text-xs text-slate-500">
                  Autor: {listing.author_display_name} • status: {MARKETPLACE_STATUS_LABEL[listing.status as keyof typeof MARKETPLACE_STATUS_LABEL]}
                  {listing.latest_payment_status ? ` • plată: ${listing.latest_payment_status}` : ""}
                </p>
              </div>
              <Link href={`/marketplace/${listing.id}`} className="text-sm font-semibold text-primary hover:underline">
                Deschide
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              <ApproveMarketplaceButton listingId={listing.id} />
              <RejectMarketplaceForm listingId={listing.id} />
              <RemoveMarketplaceButton listingId={listing.id} />
            </div>
          </Card>
        ))}
        {!queueRes.data?.length ? <Card>Nu există anunțuri în review.</Card> : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Rapoarte marketplace</h2>
        {reportsRes.data?.map((report) => (
          <Card key={report.id} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                Raport #{report.id} • listing {report.listing_id} • {report.reason}
              </p>
              <CloseMarketplaceReportButton reportId={report.id} />
            </div>
            {report.details ? <p className="text-sm text-slate-600">{report.details}</p> : null}
            <p className="text-xs text-slate-500">{formatDate(report.created_at)}</p>
            <div>
              <Link href={`/marketplace/${report.listing_id}`} className="text-sm font-semibold text-primary hover:underline">
                Vezi anunț
              </Link>
            </div>
          </Card>
        ))}
        {!reportsRes.data?.length ? <Card>Nu există rapoarte deschise.</Card> : null}
      </section>
    </div>
  );
}
