"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NewsItem = {
  id: number;
  title: string;
  url: string;
  source_name: string;
};

type RunningNewsTickerProps = {
  isAuthenticated: boolean;
  items: NewsItem[];
};

function shouldShowTicker(pathname: string) {
  if (pathname === "/") return true;
  if (pathname === "/explore") return true;
  if (pathname === "/inbox") return true;
  if (pathname === "/noutati") return true;
  if (pathname === "/profile") return true;
  if (pathname.startsWith("/profile/")) return true;
  if (pathname === "/blog") return true;
  if (pathname.startsWith("/blog/")) return true;
  if (pathname === "/marketplace") return true;
  if (pathname.startsWith("/marketplace/")) return true;
  if (pathname.startsWith("/admin/marketplace")) return true;
  if (pathname.startsWith("/cities/")) return true;
  if (pathname.startsWith("/threads/")) return true;
  return false;
}

export function RunningNewsTicker({ isAuthenticated, items }: RunningNewsTickerProps) {
  const pathname = usePathname() ?? "/";

  if (!isAuthenticated) return null;
  if (!shouldShowTicker(pathname)) return null;

  return (
    <section className="sticky top-[68px] z-10 -mx-4 border-b border-white/70 bg-white/70 backdrop-blur-xl md:-mx-6">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2 md:px-6">
        <Link
          href="/noutati"
          className="shrink-0 rounded-full bg-ruby/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ruby"
        >
          Running News
        </Link>

        {items.length ? (
          <div className="dh-ticker w-full overflow-hidden">
            <div className="dh-ticker-track">
              {[...items, ...items].map((item, idx) => (
                <a
                  key={`${item.id}-${idx}`}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="dh-ticker-item"
                >
                  <span className="text-primary">{item.source_name}</span>
                  <span className="mx-2 text-slate-400">•</span>
                  <span>{item.title}</span>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full text-sm text-slate-600">
            Noutățile se încarcă. <Link href="/noutati" className="font-semibold text-primary">Vezi pagina Noutăți</Link>
          </div>
        )}
      </div>
    </section>
  );
}
