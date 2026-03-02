import Link from "next/link";
import { requireAdmin } from "@/lib/server-helpers";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import {
  AmbassadorForm,
  CloseReportButton,
  CommentRemoveButton,
  SeedWelcomeThreadsButton,
  ThreadModerationButtons,
  UserModerationForm
} from "@/components/admin/moderation-actions";
import { SyncNewsButton } from "@/components/news/sync-news-button";
import { formatDate } from "@/lib/utils";

export default async function AdminPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Admin moderare</h1>
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">
          Demo Mode: moderarea necesită conectarea Supabase.
        </div>
      </div>
    );
  }

  const user = await requireAdmin();
  const supabase = createClient();

  const [
    { data: reports },
    { data: recentThreads },
    { data: recentComments },
    { data: recentUsers },
    { data: myProfile },
    openReportsCount,
    threadCount,
    commentCount,
    marketplaceReviewCount,
    marketplaceReportsCount
  ] =
    await Promise.all([
      supabase
        .from("reports")
        .select("id,reporter_id,target_type,target_id,reason,details,status,created_at")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("threads")
        .select("id,title,author_id,status,created_at")
        .neq("status", "removed")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("comments")
        .select("id,thread_id,author_id,body,status,created_at")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("profiles")
        .select("id,display_name,is_verified,role,created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase.from("profiles").select("id,role").eq("id", user.id).maybeSingle(),
      supabase.from("reports").select("id", { head: true, count: "exact" }).eq("status", "open"),
      supabase.from("threads").select("id", { head: true, count: "exact" }).neq("status", "removed"),
      supabase.from("comments").select("id", { head: true, count: "exact" }).eq("status", "active"),
      supabase.from("marketplace_listings").select("id", { head: true, count: "exact" }).eq("status", "under_review"),
      supabase.from("marketplace_reports").select("id", { head: true, count: "exact" }).eq("status", "open")
    ]);

  return (
    <div className="space-y-5">
      <div className="dh-glass rounded-3xl p-6">
        <p className="dh-subtle-label">Moderare operațională</p>
        <h1 className="mt-2 text-3xl font-semibold">Admin Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Queue raportări, control rapid pe conținut și bootstrap comunitate.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/admin/instructiuni"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Instrucțiuni Admin
          </Link>
          <Link
            href="/admin/marketplace"
            className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40"
          >
            Marketplace
          </Link>
          {myProfile?.role === "super_admin" ? (
            <Link
              href="/super-admin"
              className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40"
            >
              Super Admin
            </Link>
          ) : null}
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Raportări deschise</p>
          <p className="mt-1 text-2xl font-semibold text-ruby">{openReportsCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Thread-uri active</p>
          <p className="mt-1 text-2xl font-semibold">{threadCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Comentarii active</p>
          <p className="mt-1 text-2xl font-semibold">{commentCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Marketplace în review</p>
          <p className="mt-1 text-2xl font-semibold">{marketplaceReviewCount.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-slate-500">Rapoarte marketplace</p>
          <p className="mt-1 text-2xl font-semibold text-ruby">{marketplaceReportsCount.count ?? 0}</p>
        </Card>
      </section>

      <div>
        <h2 className="text-lg font-semibold">Queue raportări și acțiuni</h2>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Raportări deschise</h2>
        {reports?.map((report) => (
          <Card key={report.id} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm">
                <p>
                  <span className="font-medium">#{report.id}</span> • {report.target_type} • target {report.target_id}
                </p>
                <p className="text-xs text-slate-500">{formatDate(report.created_at)}</p>
              </div>
              <CloseReportButton reportId={report.id} />
            </div>
            <p className="text-sm text-slate-700">Motiv: {report.reason}</p>
            {report.details ? <p className="text-sm text-slate-600">Detalii: {report.details}</p> : null}

            {report.target_type === "thread" ? (
              <ThreadModerationButtons threadId={Number(report.target_id)} />
            ) : null}
            {report.target_type === "comment" ? (
              <CommentRemoveButton commentId={Number(report.target_id)} />
            ) : null}
            {report.target_type === "user" ? <UserModerationForm userId={report.target_id} /> : null}
          </Card>
        ))}
        {!reports?.length && <Card>Nu există raportări deschise.</Card>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Thread-uri recente</h2>
        <div className="space-y-2">
          {recentThreads?.map((thread) => (
            <Card key={thread.id} className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">#{thread.id} {thread.title}</p>
                <p className="text-xs text-slate-500">{formatDate(thread.created_at)} • status: {thread.status}</p>
              </div>
              <ThreadModerationButtons threadId={thread.id} />
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Comentarii recente</h2>
        <div className="space-y-2">
          {recentComments?.map((comment) => (
            <Card key={comment.id} className="space-y-2">
              <p className="text-sm text-slate-700">{comment.body}</p>
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">Thread {comment.thread_id} • {formatDate(comment.created_at)}</p>
                <CommentRemoveButton commentId={comment.id} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Utilizatori recenți</h2>
        <div className="space-y-2">
          {recentUsers?.map((profile) => (
            <Card key={profile.id}>
              <p className="font-medium">{profile.display_name}</p>
              <p className="text-xs text-slate-500">
                {profile.id} • verificat: {profile.is_verified ? "da" : "nu"}
              </p>
              <div className="mt-2">
                <UserModerationForm userId={profile.id} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Ambasador oraș (opțional MVP)</h2>
        <AmbassadorForm />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Bootstrap comunitate</h2>
        <Card className="space-y-3">
          <p className="text-sm text-slate-600">
            Creează automat câte un thread pinned „Bun venit” în fiecare oraș, vizibil pentru toți utilizatorii.
          </p>
          <SeedWelcomeThreadsButton />
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Noutăți automate</h2>
        <Card className="space-y-3">
          <p className="text-sm text-slate-600">
            Scrape automat feed-uri web care menționează Moldova/Chișinău/moldoveni și publică snippeturi în pagina
            Noutăți.
          </p>
          <SyncNewsButton />
        </Card>
      </section>
    </div>
  );
}
