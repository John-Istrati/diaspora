import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { requireSuperAdmin } from "@/lib/server-helpers";
import { createClient } from "@/lib/supabase/server";
import { getAvailableAiProviders } from "@/lib/ai/assistant";
import { Card } from "@/components/ui/card";
import { RoleManagementForm } from "@/components/super-admin/role-management-form";
import { AiAssistantPanel } from "@/components/super-admin/ai-assistant-panel";
import { SeedWelcomeThreadsButton } from "@/components/admin/moderation-actions";
import { SyncNewsButton } from "@/components/news/sync-news-button";
import { BlogAuthorApprovalForm } from "@/components/blog/blog-author-approval-form";

type MetricCardProps = {
  label: string;
  value: number | string | null;
  hint?: string;
  tone?: "default" | "warn" | "success";
};

function MetricCard({ label, value, hint, tone = "default" }: MetricCardProps) {
  return (
    <div
      className={`sa-kpi ${
        tone === "warn" ? "sa-kpi-warn" : tone === "success" ? "sa-kpi-success" : ""
      }`}
    >
      <p className="text-[11px] uppercase tracking-[0.11em] text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-100">{value ?? "-"}</p>
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}

type CountResponse = {
  count: number | null;
  error: { message: string } | null;
};

export default async function SuperAdminPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Super Admin</h1>
        <Card className="text-slate-600">Demo Mode: dashboard-ul super admin necesită Supabase.</Card>
      </div>
    );
  }

  const me = await requireSuperAdmin();
  const supabase = createClient();

  const now = Date.now();
  const date7 = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  const date30 = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [
    usersCount,
    adminsCount,
    superAdminsCount,
    threadsCount,
    commentsCount,
    openReportsCount,
    activeBansCount,
    newsCount,
    admins,
    aiLogs,
    approvedBlogAuthors,
    users7d,
    users30d,
    threads30d,
    comments30d,
    messages30d,
    blogsPublishedTotal,
    blogsPublished30d,
    blogLikes30d,
    pageViews7d,
    pageViews30d,
    pageViewsRows30d,
    monetizationRows30d,
    contributorThreads30d,
    contributorComments30d,
    contributorMessages30d,
    contributorBlogs30d,
    countriesRes,
    profilesCountries,
    blogSubjectsRes,
    marketplaceListingsAgg,
    marketplacePaymentsAgg,
    marketplaceCitiesRes
  ] = await Promise.all([
    supabase.from("profiles").select("id", { head: true, count: "exact" }),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).eq("role", "admin"),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).eq("role", "super_admin"),
    supabase.from("threads").select("id", { head: true, count: "exact" }).neq("status", "removed"),
    supabase.from("comments").select("id", { head: true, count: "exact" }).eq("status", "active"),
    supabase.from("reports").select("id", { head: true, count: "exact" }).eq("status", "open"),
    supabase.from("bans").select("id", { head: true, count: "exact" }),
    supabase.from("news_items").select("id", { head: true, count: "exact" }),
    supabase
      .from("profiles")
      .select("id,display_name,role,is_verified,created_at")
      .in("role", ["admin", "super_admin"])
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ai_assistant_logs")
      .select("id,provider,model,user_message,assistant_message,created_at")
      .eq("user_id", me.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("blog_author_approvals").select("user_id,approved_by,note,created_at").order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).gte("created_at", date7),
    supabase.from("profiles").select("id", { head: true, count: "exact" }).gte("created_at", date30),
    supabase.from("threads").select("id", { head: true, count: "exact" }).gte("created_at", date30).neq("status", "removed"),
    supabase.from("comments").select("id", { head: true, count: "exact" }).gte("created_at", date30).eq("status", "active"),
    supabase.from("messages").select("id", { head: true, count: "exact" }).gte("created_at", date30),
    supabase.from("blog_posts").select("id", { head: true, count: "exact" }).eq("status", "published"),
    supabase.from("blog_posts").select("id", { head: true, count: "exact" }).eq("status", "published").gte("published_at", date30),
    supabase.from("blog_post_likes").select("id", { head: true, count: "exact" }).gte("created_at", date30),
    supabase.from("page_view_events").select("id", { head: true, count: "exact" }).gte("created_at", date7),
    supabase.from("page_view_events").select("id", { head: true, count: "exact" }).gte("created_at", date30),
    supabase.from("page_view_events").select("path").gte("created_at", date30).limit(5000),
    supabase.from("monetization_events").select("event_type,value,slot,path").gte("created_at", date30).limit(5000),
    supabase.from("threads").select("author_id").gte("created_at", date30).neq("status", "removed").limit(5000),
    supabase.from("comments").select("author_id").gte("created_at", date30).eq("status", "active").limit(5000),
    supabase.from("messages").select("sender_id").gte("created_at", date30).limit(5000),
    supabase.from("blog_posts").select("author_id").gte("created_at", date30).eq("status", "published").limit(5000),
    supabase.from("countries").select("id,name"),
    supabase.from("profiles").select("country_id").not("country_id", "is", null).limit(10000),
    supabase.from("blog_post_overview").select("subject,like_count").eq("status", "published").limit(5000),
    supabase
      .from("marketplace_listings")
      .select("id,status,category,city_id,created_at,approved_at")
      .limit(5000),
    supabase
      .from("marketplace_payments")
      .select("payment_status,amount_cents,created_at")
      .limit(5000),
    supabase.from("cities").select("id,name").limit(10000)
  ]);

  const approvalIds = (approvedBlogAuthors.data ?? []).map((item) => item.user_id);
  const { data: approvalProfiles } = approvalIds.length
    ? await supabase.from("profiles").select("id,display_name").in("id", approvalIds)
    : { data: [] as Array<{ id: string; display_name: string | null }> };
  const profileMap = new Map((approvalProfiles ?? []).map((item) => [item.id, item.display_name]));

  const contributors = new Set<string>();
  (contributorThreads30d.data ?? []).forEach((item) => contributors.add(item.author_id));
  (contributorComments30d.data ?? []).forEach((item) => contributors.add(item.author_id));
  (contributorMessages30d.data ?? []).forEach((item) => contributors.add(item.sender_id));
  (contributorBlogs30d.data ?? []).forEach((item) => contributors.add(item.author_id));
  const activeContributors30d = contributors.size;

  const pathCounts = new Map<string, number>();
  (pageViewsRows30d.data ?? []).forEach((row) => {
    pathCounts.set(row.path, (pathCounts.get(row.path) ?? 0) + 1);
  });
  const topPaths = Array.from(pathCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const countryNameMap = new Map((countriesRes.data ?? []).map((item) => [item.id, item.name]));
  const countryCounts = new Map<string, number>();
  (profilesCountries.data ?? []).forEach((row) => {
    const label = countryNameMap.get(row.country_id as number) ?? "Necunoscut";
    countryCounts.set(label, (countryCounts.get(label) ?? 0) + 1);
  });
  const topCountries = Array.from(countryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const subjectAgg = new Map<string, { posts: number; likes: number }>();
  (blogSubjectsRes.data ?? []).forEach((row) => {
    const current = subjectAgg.get(row.subject) ?? { posts: 0, likes: 0 };
    current.posts += 1;
    current.likes += row.like_count ?? 0;
    subjectAgg.set(row.subject, current);
  });
  const topSubjects = Array.from(subjectAgg.entries())
    .map(([subject, agg]) => ({ subject, ...agg }))
    .sort((a, b) => b.likes - a.likes || b.posts - a.posts)
    .slice(0, 5);

  const marketplaceListingsRows = marketplaceListingsAgg.data ?? [];
  const marketplacePaymentsRows = marketplacePaymentsAgg.data ?? [];
  const marketplaceSetupError = marketplaceListingsAgg.error?.message || marketplacePaymentsAgg.error?.message || null;

  const marketplaceCreated30d = marketplaceListingsRows.filter(
    (row) => row.created_at && row.created_at >= date30
  ).length;
  const marketplacePublished30d = marketplaceListingsRows.filter(
    (row) => row.status === "published" && row.approved_at && row.approved_at >= date30
  ).length;
  const marketplaceUnderReview = marketplaceListingsRows.filter((row) => row.status === "under_review").length;

  const marketplacePaid30dRows = marketplacePaymentsRows.filter(
    (row) => row.payment_status === "paid" && row.created_at && row.created_at >= date30
  );
  const marketplacePaid7dRows = marketplacePaymentsRows.filter(
    (row) => row.payment_status === "paid" && row.created_at && row.created_at >= date7
  );
  const marketplaceRefund30dRows = marketplacePaymentsRows.filter(
    (row) => row.payment_status === "refunded" && row.created_at && row.created_at >= date30
  );

  const marketplaceRevenue30d = marketplacePaid30dRows.reduce(
    (sum, row) => sum + Number(row.amount_cents ?? 0),
    0
  );
  const marketplaceRevenue7d = marketplacePaid7dRows.reduce(
    (sum, row) => sum + Number(row.amount_cents ?? 0),
    0
  );
  const marketplaceRefundRate30d = marketplacePaid30dRows.length
    ? (marketplaceRefund30dRows.length / marketplacePaid30dRows.length) * 100
    : 0;
  const marketplaceConversion30d = marketplaceCreated30d
    ? (marketplacePublished30d / marketplaceCreated30d) * 100
    : 0;

  const cityNameMap = new Map((marketplaceCitiesRes.data ?? []).map((item) => [item.id, item.name]));
  const topMarketplaceCitiesMap = new Map<string, number>();
  marketplaceListingsRows
    .filter((row) => row.status === "published")
    .forEach((row) => {
      const city = cityNameMap.get(row.city_id) ?? "Necunoscut";
      topMarketplaceCitiesMap.set(city, (topMarketplaceCitiesMap.get(city) ?? 0) + 1);
    });
  const topMarketplaceCities = Array.from(topMarketplaceCitiesMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const adRows = monetizationRows30d.data ?? [];
  const adImpressions = adRows.filter((row) => row.event_type === "ad_impression").length;
  const adClicks = adRows.filter((row) => row.event_type === "ad_click").length;
  const adRevenue = adRows
    .filter((row) => row.event_type === "ad_revenue")
    .reduce((sum, row) => sum + Number(row.value ?? 0), 0);
  const adCtr = adImpressions ? (adClicks / adImpressions) * 100 : 0;

  const adsenseClientConfigured = Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID);
  const adSlotsConfigured = [
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_TOP,
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_INLINE,
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_THREAD_INLINE
  ].filter(Boolean).length;

  let monetizationScore = 0;
  if ((users30d.count ?? 0) >= 200) monetizationScore += 25;
  if ((pageViews30d.count ?? 0) >= 5000) monetizationScore += 25;
  if ((blogsPublished30d.count ?? 0) >= 20) monetizationScore += 20;
  if ((approvedBlogAuthors.data?.length ?? 0) >= 5) monetizationScore += 10;
  if (adsenseClientConfigured) monetizationScore += 20;

  const monetizationStage =
    monetizationScore >= 80 ? "Ready to scale" : monetizationScore >= 50 ? "Pilot ready" : "Foundation phase";

  const analyticsSetupError =
    (pageViews7d as CountResponse).error?.message ||
    (pageViews30d as CountResponse).error?.message ||
    monetizationRows30d.error?.message ||
    null;

  const availableProviders = getAvailableAiProviders();

  return (
    <div className="sa-shell space-y-6">
      <section className="sa-hero">
        <div className="sa-grid-lines" />
        <p className="sa-eyebrow">Super Admin Control Plane</p>
        <h1 className="mt-2 text-4xl font-semibold text-slate-100 md:text-5xl">Futuristic Ops Dashboard</h1>
        <p className="mt-3 max-w-3xl text-sm text-slate-300 md:text-base">
          Monitoring end-to-end pentru comunitate, growth și monetizare. Accent pe performanță, risc operațional și
          readiness pentru AdSense.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/super-admin/instructiuni" className="sa-btn-primary">
            Instrucțiuni Super Admin
          </Link>
          <Link href="/admin" className="sa-btn-secondary">
            Moderare Admin
          </Link>
          <Link href="/admin/marketplace" className="sa-btn-secondary">
            Marketplace Queue
          </Link>
          <Link href="/blog" className="sa-btn-secondary">
            Blog Public
          </Link>
        </div>
      </section>

      {analyticsSetupError ? (
        <div className="sa-alert">
          Analytics monetizare nu este inițializat complet. Rulează migrarea `202603010007_monetization_analytics.sql`.
          <p className="mt-1 text-xs text-orange-200/80">Detaliu: {analyticsSetupError}</p>
        </div>
      ) : null}

      {marketplaceSetupError ? (
        <div className="sa-alert">
          Marketplace analytics nu este inițializat complet. Rulează migrările `202603010009_marketplace_core.sql` și
          `202603010010_marketplace_rls_and_functions.sql`.
          <p className="mt-1 text-xs text-orange-200/80">Detaliu: {marketplaceSetupError}</p>
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Utilizatori total" value={usersCount.count ?? 0} />
        <MetricCard label="Admini" value={adminsCount.count ?? 0} />
        <MetricCard label="Super Admini" value={superAdminsCount.count ?? 0} />
        <MetricCard label="Utilizatori noi (7d)" value={users7d.count ?? 0} />
        <MetricCard label="Utilizatori noi (30d)" value={users30d.count ?? 0} />
        <MetricCard label="Contributori activi (30d)" value={activeContributors30d} hint="threads + comentarii + chat + blog" />
        <MetricCard label="Thread-uri active" value={threadsCount.count ?? 0} />
        <MetricCard label="Comentarii active" value={commentsCount.count ?? 0} />
        <MetricCard label="Mesaje (30d)" value={messages30d.count ?? 0} />
        <MetricCard label="Raportări deschise" value={openReportsCount.count ?? 0} tone="warn" />
        <MetricCard label="Bans total" value={activeBansCount.count ?? 0} />
        <MetricCard label="Noutăți indexate" value={newsCount.count ?? 0} />
        <MetricCard label="Bloguri publicate total" value={blogsPublishedTotal.count ?? 0} />
        <MetricCard label="Bloguri publicate (30d)" value={blogsPublished30d.count ?? 0} />
        <MetricCard label="Like-uri blog (30d)" value={blogLikes30d.count ?? 0} />
        <MetricCard label="Autori blog aprobați" value={approvedBlogAuthors.data?.length ?? 0} tone="success" />
        <MetricCard label="Marketplace în review" value={marketplaceUnderReview} tone="warn" />
        <MetricCard
          label="Marketplace revenue (7d)"
          value={`€${(marketplaceRevenue7d / 100).toFixed(2)}`}
          tone="success"
        />
        <MetricCard
          label="Marketplace revenue (30d)"
          value={`€${(marketplaceRevenue30d / 100).toFixed(2)}`}
          tone="success"
        />
        <MetricCard label="Marketplace conversion (30d)" value={`${marketplaceConversion30d.toFixed(1)}%`} />
        <MetricCard label="Marketplace refund rate (30d)" value={`${marketplaceRefundRate30d.toFixed(1)}%`} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(22rem,26rem)_minmax(0,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-28">
          <RoleManagementForm dark />

          <div className="sa-panel space-y-3">
            <p className="text-sm font-semibold text-orange-200">Operațiuni globale</p>
            <div className="flex flex-wrap gap-2">
              <SeedWelcomeThreadsButton className="bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:brightness-110" />
              <SyncNewsButton className="bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:brightness-110" />
            </div>
            <p className="text-xs text-slate-400">
              Bootstrap comunitate + sincronizare noutăți. Acțiuni recomandate după deploy sau seed nou.
            </p>
          </div>

          <div className="sa-panel space-y-2">
            <p className="text-sm font-semibold text-orange-200">Admini activi</p>
            <div className="space-y-2">
              {admins.data?.map((profile) => (
                <div key={profile.id} className="rounded-lg border border-orange-300/20 bg-slate-950/50 p-2 text-sm">
                  <p className="font-medium text-slate-100">
                    {profile.display_name} <span className="text-xs text-orange-300">({profile.role})</span>
                  </p>
                  <p className="text-xs text-slate-400">{profile.id}</p>
                </div>
              ))}
              {!admins.data?.length ? <p className="text-sm text-slate-400">Nu există admini configurați.</p> : null}
            </div>
          </div>

          <BlogAuthorApprovalForm
            dark
            approvedAuthors={
              (approvedBlogAuthors.data ?? []).map((item) => ({
                user_id: item.user_id,
                approved_by: item.approved_by,
                note: item.note,
                created_at: item.created_at,
                profile: { display_name: profileMap.get(item.user_id) ?? null }
              }))
            }
          />
        </aside>

        <AiAssistantPanel
          dark
          availableProviders={availableProviders}
          initialLogs={(aiLogs.data ?? []) as Array<{
            id: number;
            provider: string;
            model: string;
            user_message: string;
            assistant_message: string;
            created_at: string;
          }>}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="sa-panel space-y-3 lg:col-span-2">
          <h2 className="text-lg font-semibold text-orange-200">Audience & Traffic</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard label="Pageviews (7d)" value={pageViews7d.count ?? 0} />
            <MetricCard label="Pageviews (30d)" value={pageViews30d.count ?? 0} />
            <MetricCard label="Growth content (30d)" value={(threads30d.count ?? 0) + (comments30d.count ?? 0)} hint="threads + comentarii" />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-orange-300/20 bg-slate-950/45 p-3">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Top rute (30d)</p>
              <div className="mt-2 space-y-1.5 text-sm">
                {topPaths.map(([path, views]) => (
                  <p key={path} className="flex items-center justify-between text-slate-200">
                    <span>{path}</span>
                    <span className="text-orange-300">{views}</span>
                  </p>
                ))}
                {!topPaths.length ? <p className="text-slate-400">Fără date încă.</p> : null}
              </div>
            </div>

            <div className="rounded-xl border border-orange-300/20 bg-slate-950/45 p-3">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Top țări comunitate</p>
              <div className="mt-2 space-y-1.5 text-sm">
                {topCountries.map(([country, users]) => (
                  <p key={country} className="flex items-center justify-between text-slate-200">
                    <span>{country}</span>
                    <span className="text-orange-300">{users}</span>
                  </p>
                ))}
                {!topCountries.length ? <p className="text-slate-400">Fără date încă.</p> : null}
              </div>
            </div>
          </div>
        </div>

        <div className="sa-panel space-y-3">
          <h2 className="text-lg font-semibold text-orange-200">Monetization Cockpit</h2>
          <p className="text-xs text-slate-400">AdSense + ad telemetry + marketplace revenue/refund tracking.</p>
          <div className="grid gap-2">
            <MetricCard label="Ad impressions (30d)" value={adImpressions} />
            <MetricCard label="Ad clicks (30d)" value={adClicks} />
            <MetricCard label="CTR" value={`${adCtr.toFixed(2)}%`} />
            <MetricCard label="Ad revenue logged" value={`$${adRevenue.toFixed(2)}`} />
            <MetricCard label="Marketplace paid tx (30d)" value={marketplacePaid30dRows.length} />
            <MetricCard label="Marketplace refund tx (30d)" value={marketplaceRefund30dRows.length} />
          </div>
          <div className="rounded-xl border border-orange-300/20 bg-slate-950/45 p-3 text-sm">
            <p className="text-slate-300">
              AdSense client:{" "}
              <span className={adsenseClientConfigured ? "text-emerald-300" : "text-orange-300"}>
                {adsenseClientConfigured ? "configurat" : "neconfigurat"}
              </span>
            </p>
            <p className="text-slate-300">
              Slot-uri configurate: <span className="text-orange-300">{adSlotsConfigured}</span>
            </p>
            <p className="mt-2 text-slate-300">
              Monetization score: <span className="text-orange-300">{monetizationScore}/100</span>
            </p>
            <p className="text-xs text-slate-400">Stage: {monetizationStage}</p>
            <p className="mt-2 text-slate-300">
              Marketplace revenue (30d):{" "}
              <span className="text-orange-300">€{(marketplaceRevenue30d / 100).toFixed(2)}</span>
            </p>
            <p className="text-xs text-slate-400">
              Conversion paid/published (30d): {marketplaceConversion30d.toFixed(1)}% • Refund rate:{" "}
              {marketplaceRefundRate30d.toFixed(1)}%
            </p>
          </div>
        </div>
      </section>

      <section className="sa-panel space-y-3">
        <h2 className="text-lg font-semibold text-orange-200">Blog Performance Intelligence</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {topSubjects.map((row) => (
            <div key={row.subject} className="rounded-xl border border-orange-300/20 bg-slate-950/45 p-3 text-sm">
              <p className="font-semibold text-slate-100">{row.subject}</p>
              <p className="text-slate-400">Postări: {row.posts}</p>
              <p className="text-orange-300">Like-uri: {row.likes}</p>
            </div>
          ))}
          {!topSubjects.length ? <p className="text-sm text-slate-400">Nu există încă date de performanță pe subiecte.</p> : null}
        </div>
      </section>

      <section className="sa-panel space-y-3">
        <h2 className="text-lg font-semibold text-orange-200">Marketplace Intelligence</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {topMarketplaceCities.map(([city, count]) => (
            <div key={city} className="rounded-xl border border-orange-300/20 bg-slate-950/45 p-3 text-sm">
              <p className="font-semibold text-slate-100">{city}</p>
              <p className="text-orange-300">Anunțuri publicate: {count}</p>
            </div>
          ))}
          {!topMarketplaceCities.length ? (
            <p className="text-sm text-slate-400">Nu există încă date marketplace pentru top orașe.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
