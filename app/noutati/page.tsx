import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { SyncNewsButton } from "@/components/news/sync-news-button";

export default async function NewsPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Noutăți</h1>
        <Card>
          <p className="text-sm text-slate-600">
            Funcția de noutăți automate este disponibilă după conectarea Supabase.
          </p>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const [{ data: session }, { data: items, error }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("news_items")
      .select("id,title,url,snippet,source_name,published_at,matched_keywords,created_at")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  const user = session.user;
  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
    : { data: null as { role: string } | null };
  const isAdmin = profile?.role === "admin" || profile?.role === "super_admin";

  const setupError = error?.message;

  if (setupError) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Noutăți</h1>
        <Card className="space-y-2">
          <p className="font-medium text-ruby">Noutățile nu sunt încă inițializate în baza de date.</p>
          <p className="text-sm text-slate-700">
            Rulează migrarea `202603010003_news_items.sql`, apoi sincronizează din admin.
          </p>
          <p className="text-xs text-slate-500">Detaliu: {setupError}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="dh-glass rounded-3xl p-6 md:p-8">
        <p className="dh-subtle-label">Automatizare media</p>
        <h1 className="mt-2 text-4xl font-semibold">Noutăți Moldova</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          Snippeturi automate din surse web unde apar mențiuni despre Moldova, Chișinău sau moldoveni.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {isAdmin ? <SyncNewsButton /> : null}
          <Link href="/explore" className="rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-primary/40">
            Înapoi la comunitate
          </Link>
        </div>
      </section>

      <section className="grid gap-3">
        {items?.map((item) => (
          <Card key={item.id} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
                {item.source_name}
              </span>
              <span>{formatDate(item.published_at ?? item.created_at)}</span>
            </div>

            <a href={item.url} target="_blank" rel="noreferrer" className="block text-xl font-semibold text-slate-900 hover:text-primary">
              {item.title}
            </a>

            <p className="text-sm leading-relaxed text-slate-700">{item.snippet}</p>

            <div className="flex flex-wrap gap-2">
              {(item.matched_keywords ?? []).slice(0, 5).map((keyword: string) => (
                <span key={keyword} className="rounded-full bg-amber-100/70 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  #{keyword}
                </span>
              ))}
            </div>
          </Card>
        ))}

        {!items?.length && (
          <Card className="space-y-2">
            <p className="text-slate-700">Nu există snippeturi încă.</p>
            <p className="text-sm text-slate-600">
              {isAdmin
                ? "Primul import pornește automat la prima deschidere în dashboard. Poți folosi și sincronizare manuală din admin."
                : "Primul import pornește automat la prima deschidere în dashboard. Revino în câteva secunde."}
            </p>
          </Card>
        )}
      </section>
    </div>
  );
}
