import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { RunningNewsTicker } from "@/components/news/running-news-ticker";
import { syncNewsSnippets } from "@/lib/news/sync";

type NewsItem = {
  id: number;
  title: string;
  url: string;
  source_name: string;
};

let bootstrapPromise: Promise<void> | null = null;
let lastBootstrapAttemptAt = 0;
const BOOTSTRAP_RETRY_MS = 15 * 60 * 1000;

async function ensureFirstNewsSync() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  const now = Date.now();
  if (bootstrapPromise) {
    await bootstrapPromise;
    return;
  }

  if (now - lastBootstrapAttemptAt < BOOTSTRAP_RETRY_MS) {
    return;
  }

  lastBootstrapAttemptAt = now;
  bootstrapPromise = syncNewsSnippets()
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      bootstrapPromise = null;
    });

  await bootstrapPromise;
}

async function fetchLatestNews() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("news_items")
    .select("id,title,url,source_name,published_at,created_at")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(12);

  return { data, error };
}

export async function RunningNewsFeed() {
  if (!hasSupabaseEnv()) {
    return <RunningNewsTicker isAuthenticated={false} items={[]} />;
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return <RunningNewsTicker isAuthenticated={false} items={[]} />;
  }

  let { data, error } = await fetchLatestNews();

  if (!error && (!data || data.length === 0)) {
    await ensureFirstNewsSync();
    ({ data, error } = await fetchLatestNews());
  }

  if (error) {
    return <RunningNewsTicker isAuthenticated items={[]} />;
  }

  return <RunningNewsTicker isAuthenticated items={(data ?? []) as NewsItem[]} />;
}
