import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demoCities, demoComments, demoCountries, demoProfiles, demoThreads } from "@/lib/demo-data";
import { hasSupabaseEnv } from "@/lib/env";
import { CommentForm } from "@/components/threads/comment-form";
import { LikeButton } from "@/components/threads/like-button";
import { ReportForm } from "@/components/threads/report-form";
import { ReportMenu } from "@/components/threads/report-menu";
import { MessageUserButton } from "@/components/chat/message-user-button";
import { AdSlot } from "@/components/monetization/ad-slot";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type ThreadPageProps = {
  params: { threadId: string };
};

type CommentRow = {
  id: number;
  thread_id: number;
  author_id: string;
  parent_comment_id: number | null;
  body: string;
  status: "active" | "removed";
  created_at: string;
  updated_at: string;
};

type CommentAuthorRow = {
  id: string;
  display_name: string;
  is_verified: boolean;
};

export default async function ThreadPage({ params }: ThreadPageProps) {
  const threadId = Number(params.threadId);
  if (!threadId) notFound();

  if (!hasSupabaseEnv()) {
    const thread = demoThreads.find((item) => item.id === threadId);
    if (!thread) notFound();

    const author = demoProfiles.find((item) => item.id === thread.author_id);
    const locationCountry = demoCountries.find((item) => item.id === thread.location_country_id);
    const locationCity = demoCities.find((item) => item.id === thread.location_city_id);
    const interestCountry = demoCountries.find((item) => item.id === thread.interest_country_id);

    const comments = demoComments.filter((item) => item.thread_id === threadId);
    const parentComments = comments.filter((item) => !item.parent_comment_id);
    const childrenByParent = comments.reduce<Record<number, typeof comments>>((acc, current) => {
      if (!current.parent_comment_id) return acc;
      if (!acc[current.parent_comment_id]) acc[current.parent_comment_id] = [];
      acc[current.parent_comment_id].push(current);
      return acc;
    }, {});

    return (
      <div className="space-y-5">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2 py-1">{thread.category}</span>
            <span>
              {locationCity?.name}, {locationCountry?.name}
            </span>
            <span>Interes: {interestCountry?.name}</span>
          </div>
          <h1 className="text-2xl font-semibold">{thread.title}</h1>
          <p className="whitespace-pre-wrap text-slate-700">{thread.body}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {(thread.tags ?? []).map((tag: string) => (
              <span key={tag} className="rounded-full border border-slate-200 px-2 py-1 text-slate-600">
                #{tag}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <Link href={`/profile/${author?.id ?? "demo-ana"}`} className="font-medium text-primary hover:underline">
              {author?.display_name}
              {author?.is_verified ? " ✓" : ""}
            </Link>
            <span>Creat: {formatDate(thread.created_at)}</span>
            <span>Ultima activitate: {formatDate(thread.last_activity_at)}</span>
          </div>
        </Card>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Comentarii</h2>
          <Card>
            <p className="text-sm text-slate-600">Demo Mode: comentariile live necesită Supabase.</p>
          </Card>
          {parentComments.map((comment) => {
            const commentAuthor = demoProfiles.find((item) => item.id === comment.author_id);
            const replies = childrenByParent[comment.id] ?? [];
            return (
              <Card key={comment.id} className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <Link href={`/profile/${comment.author_id}`} className="font-medium text-primary hover:underline">
                    {commentAuthor?.display_name ?? "Utilizator"}
                    {commentAuthor?.is_verified ? " ✓" : ""}
                  </Link>
                  <span>{formatDate(comment.created_at)}</span>
                </div>
                <p className="whitespace-pre-wrap text-slate-700">{comment.body}</p>
                {replies.length ? (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                    {replies.map((reply) => {
                      const replyAuthor = demoProfiles.find((item) => item.id === reply.author_id);
                      return (
                        <div key={reply.id} className="rounded-lg border border-slate-200 bg-white p-3">
                          <p className="text-xs text-slate-500">
                            {replyAuthor?.display_name ?? "Utilizator"} • {formatDate(reply.created_at)}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{reply.body}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </section>
      </div>
    );
  }

  const supabase = createClient();

  const [
    {
      data: { user }
    },
    { data: thread }
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("threads").select("*").eq("id", threadId).maybeSingle()
  ]);

  if (!thread || thread.status === "removed") {
    notFound();
  }

  const [{ data: author }, { data: locationCountry }, { data: locationCity }, { data: interestCountry }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id,display_name,is_verified,country_id,city_id")
        .eq("id", thread.author_id)
        .maybeSingle(),
      supabase.from("countries").select("id,name").eq("id", thread.location_country_id).maybeSingle(),
      supabase.from("cities").select("id,name").eq("id", thread.location_city_id).maybeSingle(),
      supabase.from("countries").select("id,name").eq("id", thread.interest_country_id).maybeSingle()
    ]);

  const { data: commentsRaw } = await supabase
    .from("comments")
    .select("id,thread_id,author_id,parent_comment_id,body,status,created_at,updated_at")
    .eq("thread_id", threadId)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  const comments = (commentsRaw ?? []) as CommentRow[];
  const authorIds = [...new Set((comments ?? []).map((comment) => comment.author_id))];
  const { data: commentAuthorsRaw } = authorIds.length
    ? await supabase.from("profiles").select("id,display_name,is_verified").in("id", authorIds)
    : { data: [] as CommentAuthorRow[] };

  const commentAuthors = (commentAuthorsRaw ?? []) as CommentAuthorRow[];
  const commentsByAuthor = new Map(commentAuthors.map((item) => [item.id, item]));
  const parentComments = comments.filter((item) => !item.parent_comment_id);

  const childrenByParent = comments.reduce<Record<number, CommentRow[]>>((acc, current) => {
    if (!current.parent_comment_id) return acc;
    if (!acc[current.parent_comment_id]) acc[current.parent_comment_id] = [];
    acc[current.parent_comment_id].push(current);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-100 px-2 py-1">{thread.category}</span>
          <span>
            {locationCity?.name}, {locationCountry?.name}
          </span>
          <span>Interes: {interestCountry?.name}</span>
        </div>

        <h1 className="text-2xl font-semibold">{thread.title}</h1>
        <p className="whitespace-pre-wrap text-slate-700">{thread.body}</p>

        <div className="flex flex-wrap gap-2 text-xs">
          {(thread.tags ?? []).map((tag: string) => (
            <span key={tag} className="rounded-full border border-slate-200 px-2 py-1 text-slate-600">
              #{tag}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <Link href={`/profile/${author?.id}`} className="font-medium text-primary hover:underline">
            {author?.display_name}
            {author?.is_verified ? " ✓" : ""}
          </Link>
          <span>Creat: {formatDate(thread.created_at)}</span>
          <span>Ultima activitate: {formatDate(thread.last_activity_at)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user ? <LikeButton mode="thread" threadId={threadId} /> : null}
          {user ? <ReportForm targetType="thread" targetId={String(thread.id)} /> : null}
          {user && user.id !== thread.author_id ? <MessageUserButton targetUserId={thread.author_id} /> : null}
        </div>

        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_THREAD_INLINE ?? ""} path={`/threads/${thread.id}`} />

        {thread.status === "locked" ? (
          <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-700">Thread blocat de moderatori.</p>
        ) : null}
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Comentarii</h2>

        {user && thread.status === "open" ? (
          <Card>
            <CommentForm threadId={threadId} />
          </Card>
        ) : (
          <Card>
            <p className="text-sm text-slate-600">
              {thread.status === "locked" ? "Comentariile sunt dezactivate." : "Intră în cont pentru comentarii."}
            </p>
          </Card>
        )}

        {parentComments.map((comment) => {
          const commentAuthor = commentsByAuthor.get(comment.author_id);
          const replies = childrenByParent[comment.id] ?? [];
          return (
            <Card key={comment.id} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <Link href={`/profile/${comment.author_id}`} className="font-medium text-primary hover:underline">
                  {commentAuthor?.display_name ?? "Utilizator"}
                  {commentAuthor?.is_verified ? " ✓" : ""}
                </Link>
                <span>{formatDate(comment.created_at)}</span>
              </div>
              <p className="whitespace-pre-wrap text-slate-700">{comment.body}</p>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {user ? <LikeButton mode="comment" commentId={comment.id} threadId={threadId} /> : null}
                </div>
                {user ? <ReportMenu targetType="comment" targetId={String(comment.id)} /> : null}
              </div>

              {replies.length ? (
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  {replies.map((reply) => {
                    const replyAuthor = commentsByAuthor.get(reply.author_id);
                    return (
                      <div key={reply.id} className="rounded-lg border border-slate-200 bg-white p-3">
                        <p className="text-xs text-slate-500">
                          {replyAuthor?.display_name ?? "Utilizator"} • {formatDate(reply.created_at)}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{reply.body}</p>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {user && thread.status === "open" ? (
                <CommentForm threadId={threadId} parentCommentId={comment.id} compact />
              ) : null}
            </Card>
          );
        })}

        {!parentComments.length && (
          <Card>
            <p className="text-slate-600">Nu există comentarii încă.</p>
          </Card>
        )}
      </section>
    </div>
  );
}
