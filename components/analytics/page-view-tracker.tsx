"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "dh_session_id";
const SEEN_KEY = "dh_seen_paths";

function getSessionId() {
  const existing = window.sessionStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.sessionStorage.setItem(SESSION_KEY, generated);
  return generated;
}

function getSeenPaths() {
  const raw = window.sessionStorage.getItem(SEEN_KEY);
  if (!raw) return new Set<string>();
  try {
    return new Set<string>(JSON.parse(raw));
  } catch {
    return new Set<string>();
  }
}

function setSeenPaths(paths: Set<string>) {
  window.sessionStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(paths)));
}

export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const path = pathname ?? "/";
    const seen = getSeenPaths();
    if (seen.has(path)) return;

    seen.add(path);
    setSeenPaths(seen);

    const sessionId = getSessionId();
    void fetch("/api/analytics/page-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path,
        referrer: document.referrer || null,
        sessionId
      }),
      keepalive: true
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
