import Link from "next/link";
import { notFound } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { BlogLikeButton } from "@/components/blog/blog-like-button";
import { AdSlot } from "@/components/monetization/ad-slot";
import { Card } from "@/components/ui/card";
import { estimateReadMinutesFromHtml, sanitizeBlogHtml } from "@/lib/blog/utils";
import { formatDate } from "@/lib/utils";

type BlogPostPageProps = {
  params: { postId: string };
};

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const postId = Number(params.postId);
  if (!postId) notFound();

  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Blog</h1>
        <Card>
          <p className="text-sm text-slate-600">Conținutul blogului este disponibil după conectarea Supabase.</p>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const [
    {
      data: { user }
    },
    { data: post }
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("blog_post_overview")
      .select(
        "id,author_id,author_display_name,author_is_verified,country_name,city_name,subject,title,body_html,cover_image_url,status,published_at,created_at,like_count"
      )
      .eq("id", postId)
      .maybeSingle()
  ]);

  if (!post || (post.status !== "published" && post.author_id !== user?.id)) {
    notFound();
  }

  const { data: related } = await supabase
    .from("blog_post_overview")
    .select("id,title,subject,published_at,like_count")
    .eq("status", "published")
    .eq("subject", post.subject)
    .neq("id", post.id)
    .order("published_at", { ascending: false })
    .limit(4);

  const safeHtml = sanitizeBlogHtml(post.body_html);

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="h-64 w-full rounded-xl border border-slate-200 object-cover"
            loading="lazy"
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">{post.subject}</span>
          <span>
            {post.city_name ?? "Global"}
            {post.country_name ? `, ${post.country_name}` : ""}
          </span>
        </div>
        <h1 className="text-3xl font-semibold">{post.title}</h1>
        <p className="text-xs text-slate-500">
          {post.author_display_name}
          {post.author_is_verified ? " ✓" : ""} • {formatDate(post.published_at ?? post.created_at)} •{" "}
          {estimateReadMinutesFromHtml(safeHtml)} min citire
        </p>

        <article
          className="prose max-w-none prose-slate prose-img:rounded-xl prose-img:border prose-img:border-slate-200"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />

        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_INLINE ?? ""} path={`/blog/${post.id}`} />

        <div className="flex items-center justify-between">
          {user ? <BlogLikeButton postId={post.id} likes={post.like_count} /> : <p className="text-sm text-slate-600">Like-uri: {post.like_count}</p>}
          <Link href="/blog" className="text-sm font-semibold text-primary hover:underline">
            Înapoi la Blog
          </Link>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Articole similare</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {related?.map((item) => (
            <Card key={item.id} className="space-y-2">
              <Link href={`/blog/${item.id}`} className="text-lg font-semibold text-slate-900 hover:text-primary">
                {item.title}
              </Link>
              <p className="text-xs text-slate-500">
                {formatDate(item.published_at)} • {item.like_count} like-uri
              </p>
            </Card>
          ))}
        </div>
        {!related?.length ? <Card>Nu există încă articole similare.</Card> : null}
      </section>
    </div>
  );
}
