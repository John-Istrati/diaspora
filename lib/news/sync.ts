import { createAdminClient } from "@/lib/supabase/server";
import { NEWS_FEED_SOURCES, NEWS_KEYWORDS, type NewsFeedSource } from "@/lib/news/sources";

type ParsedFeedItem = {
  sourceName: string;
  sourceUrl: string;
  title: string;
  url: string;
  description: string;
  publishedAt: string | null;
};

type SyncStats = {
  fetched: number;
  matched: number;
  upserted: number;
  sourceFailures: number;
};

function stripCdata(value: string) {
  return value.replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "").trim();
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function stripHtml(value: string) {
  return decodeHtmlEntities(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeForMatch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}+/gu, "");
}

function matchedKeywords(text: string) {
  const normalized = normalizeForMatch(text);
  return NEWS_KEYWORDS.filter((keyword) => normalized.includes(normalizeForMatch(keyword)));
}

function extractTag(input: string, tag: string) {
  const match = input.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!match?.[1]) return "";
  return stripCdata(match[1]);
}

function parseRss(xml: string, source: NewsFeedSource): ParsedFeedItem[] {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

  return items
    .map((item) => {
      const title = stripHtml(extractTag(item, "title"));
      const url = decodeHtmlEntities(stripCdata(extractTag(item, "link")));
      const description = stripHtml(extractTag(item, "description"));
      const pubDateRaw = stripCdata(extractTag(item, "pubDate"));
      const publishedAt = pubDateRaw ? new Date(pubDateRaw).toISOString() : null;

      return {
        sourceName: source.name,
        sourceUrl: source.url,
        title,
        url,
        description,
        publishedAt: Number.isNaN(new Date(publishedAt ?? "").getTime()) ? null : publishedAt
      };
    })
    .filter((item) => item.title && item.url);
}

function createSnippet(title: string, description: string) {
  const base = description && description.length > 40 ? description : title;
  if (base.length <= 220) return base;
  return `${base.slice(0, 217)}...`;
}

function canonicalizeUrl(rawUrl: string) {
  try {
    const url = new URL(rawUrl);
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid"
    ];
    trackingParams.forEach((param) => url.searchParams.delete(param));
    return url.toString();
  } catch {
    return rawUrl;
  }
}

async function fetchSource(source: NewsFeedSource) {
  const response = await fetch(source.url, {
    headers: {
      "User-Agent": "DiasporaHubNewsBot/1.0"
    },
    signal: AbortSignal.timeout(12000),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`${source.name}: HTTP ${response.status}`);
  }

  const xml = await response.text();
  return parseRss(xml, source);
}

export async function syncNewsSnippets(): Promise<SyncStats> {
  const settled = await Promise.allSettled(NEWS_FEED_SOURCES.map((source) => fetchSource(source)));

  const sourceFailures = settled.filter((result) => result.status === "rejected").length;
  const fetchedItems = settled
    .filter((result): result is PromiseFulfilledResult<ParsedFeedItem[]> => result.status === "fulfilled")
    .flatMap((result) => result.value);

  const dedupe = new Map<string, ParsedFeedItem & { keywords: string[] }>();

  for (const item of fetchedItems) {
    const allText = `${item.title} ${item.description}`;
    const keywords = matchedKeywords(allText);
    if (!keywords.length) continue;

    const canonicalUrl = canonicalizeUrl(item.url);
    const key = canonicalUrl || item.title.toLowerCase();

    if (dedupe.has(key)) continue;

    dedupe.set(key, {
      ...item,
      url: canonicalUrl,
      keywords
    });
  }

  const rows = Array.from(dedupe.values())
    .sort((a, b) => {
      const left = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const right = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return right - left;
    })
    .slice(0, 140)
    .map((item) => ({
      source_name: item.sourceName,
      source_url: item.sourceUrl,
      title: item.title,
      url: item.url,
      snippet: createSnippet(item.title, item.description),
      matched_keywords: item.keywords,
      published_at: item.publishedAt
    }));

  if (!rows.length) {
    return {
      fetched: fetchedItems.length,
      matched: 0,
      upserted: 0,
      sourceFailures
    };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("news_items").upsert(rows, {
    onConflict: "url"
  });

  if (error) {
    throw new Error(error.message);
  }

  return {
    fetched: fetchedItems.length,
    matched: rows.length,
    upserted: rows.length,
    sourceFailures
  };
}
