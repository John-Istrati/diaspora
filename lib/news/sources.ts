export type NewsFeedSource = {
  name: string;
  url: string;
};

export const NEWS_KEYWORDS = [
  "moldova",
  "chișinău",
  "chisinau",
  "moldovean",
  "moldoveni",
  "moldovans"
];

export const NEWS_FEED_SOURCES: NewsFeedSource[] = [
  {
    name: "Google News RO (Moldova)",
    url: "https://news.google.com/rss/search?q=(Moldova+OR+Chisinau+OR+Chișinău+OR+moldoveni)&hl=ro&gl=RO&ceid=RO:ro"
  },
  {
    name: "Google News EN (Moldova)",
    url: "https://news.google.com/rss/search?q=(Moldova+OR+Chisinau+OR+Moldovans)&hl=en-US&gl=US&ceid=US:en"
  },
  {
    name: "Google News RO (site:digi24.ro)",
    url: "https://news.google.com/rss/search?q=(Moldova+OR+Chisinau)+site:digi24.ro&hl=ro&gl=RO&ceid=RO:ro"
  },
  {
    name: "Google News RO (site:hotnews.ro)",
    url: "https://news.google.com/rss/search?q=(Moldova+OR+Chisinau)+site:hotnews.ro&hl=ro&gl=RO&ceid=RO:ro"
  }
];
