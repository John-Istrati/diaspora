import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { estimateReadMinutesFromHtml, sanitizeBlogHtml } from "@/lib/blog/utils";
import { Card } from "@/components/ui/card";
import { BlogLikeButton } from "@/components/blog/blog-like-button";
import { BlogFilters } from "@/components/blog/blog-filters";
import { AdSlot } from "@/components/monetization/ad-slot";
import { formatDate } from "@/lib/utils";

type BlogPageProps = {
  searchParams: {
    q?: string;
    countryId?: string;
    cityId?: string;
    subject?: string;
    sort?: string;
  };
};

type BlogRow = {
  id: number;
  author_id: string;
  author_display_name: string;
  author_is_verified: boolean;
  country_id: number | null;
  country_name: string | null;
  city_id: number | null;
  city_name: string | null;
  subject: string;
  title: string;
  body_html: string;
  cover_image_url: string | null;
  status: "draft" | "published" | "removed";
  published_at: string | null;
  created_at: string;
  like_count: number;
};

export default async function BlogPage({ searchParams }: BlogPageProps) {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Blog diaspora</h1>
        <Card>
          <p className="text-sm text-slate-600">Blogul este disponibil după conectarea Supabase.</p>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: approval }, countriesRes, citiesRes] = await Promise.all([
    user
      ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase.from("blog_author_approvals").select("user_id").eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("countries").select("id,name").order("name"),
    supabase.from("cities").select("id,country_id,name").order("name")
  ]);

  const canWrite = Boolean(
    profile?.role === "admin" || profile?.role === "super_admin" || approval?.user_id
  );
  const q = String(searchParams.q ?? "").trim();
  const countryId = Number(searchParams.countryId ?? 0) || 0;
  const cityId = Number(searchParams.cityId ?? 0) || 0;
  const subject = String(searchParams.subject ?? "").trim();
  const sort = searchParams.sort === "top" ? "top" : "recent";

  let query = supabase
    .from("blog_post_overview")
    .select(
      "id,author_id,author_display_name,author_is_verified,country_id,country_name,city_id,city_name,subject,title,body_html,cover_image_url,status,published_at,created_at,like_count"
    )
    .eq("status", "published");

  if (q) query = query.ilike("title", `%${q}%`);
  if (countryId) query = query.eq("country_id", countryId);
  if (cityId) query = query.eq("city_id", cityId);
  if (subject) query = query.eq("subject", subject);

  if (sort === "top") {
    query = query.order("like_count", { ascending: false }).order("published_at", { ascending: false });
  } else {
    query = query.order("published_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
  }

  const { data: posts, error } = await query.limit(100);

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Blog diaspora</h1>
        <Card>
          <p className="text-sm text-ruby">Nu am putut încărca blogurile: {error.message}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="dh-glass rounded-3xl p-6 md:p-8">
        <p className="dh-subtle-label">Vocea comunității</p>
        <h1 className="mt-2 text-4xl font-semibold">Blog diaspora</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          Ghiduri, experiențe reale, update-uri locale. Filtrează după țară, oraș și subiect.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {user && canWrite ? (
            <Link
              href="/blog/create"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Scrie blog nou
            </Link>
          ) : (
            <span className="rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-800">
              Publicarea este disponibilă pentru autori aprobați de super admin.
            </span>
          )}
        </div>
      </section>

      <BlogFilters
        countries={countriesRes.data ?? []}
        cities={citiesRes.data ?? []}
        defaultCountryId={countryId}
        defaultCityId={cityId}
        defaultSubject={subject}
        defaultSort={sort}
        defaultQuery={q}
      />

      <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_TOP ?? ""} path="/blog" />

      <section className="grid gap-4">
        {(posts as BlogRow[] | null)?.map((post) => {
          const safeHtml = sanitizeBlogHtml(post.body_html);
          const plainSnippet = safeHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

          return (
            <Card key={post.id} className="space-y-3">
            {post.cover_image_url ? (
              <img
                src={post.cover_image_url}
                alt={post.title}
                className="h-48 w-full rounded-xl border border-slate-200 object-cover"
                loading="lazy"
              />
            ) : null}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">{post.subject}</span>
              {post.like_count >= 5 ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800">Hot</span>
              ) : null}
              <span>
                {post.city_name ?? "Global"}
                {post.country_name ? `, ${post.country_name}` : ""}
              </span>
            </div>
            <Link href={`/blog/${post.id}`} className="block text-2xl font-semibold text-slate-900 hover:text-primary">
              {post.title}
            </Link>
            <p className="text-sm text-slate-700 line-clamp-3">
              {plainSnippet}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                {post.author_display_name}
                {post.author_is_verified ? " ✓" : ""} • {formatDate(post.published_at ?? post.created_at)} •{" "}
                {estimateReadMinutesFromHtml(safeHtml)} min citire
              </p>
              {user ? (
                <BlogLikeButton postId={post.id} likes={post.like_count} />
              ) : (
                <span className="text-xs text-slate-500">Like-uri: {post.like_count}</span>
              )}
            </div>
            </Card>
          );
        })}

        {!posts?.length ? (
          <Card>
            <p className="text-slate-600">Nu există bloguri pentru filtrele selectate.</p>
          </Card>
        ) : null}
      </section>

      <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_INLINE ?? ""} path="/blog" />
    </div>
  );
}
