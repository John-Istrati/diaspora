"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

type AdSlotProps = {
  slot: string;
  path: string;
  className?: string;
};

export function AdSlot({ slot, path, className }: AdSlotProps) {
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ?? "";
  const hasAdsense = Boolean(clientId && slot);

  useEffect(() => {
    if (!slot) return;
    void fetch("/api/analytics/ad-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "ad_impression",
        adNetwork: "adsense",
        slot,
        path
      }),
      keepalive: true
    }).catch(() => undefined);
  }, [path, slot]);

  useEffect(() => {
    if (!hasAdsense) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // ignore render race errors from ads script
    }
  }, [hasAdsense, slot, path]);

  if (!slot) return null;

  if (!hasAdsense) {
    return (
      <div className={`rounded-xl border border-slate-300 bg-white/70 p-4 text-center text-xs text-slate-500 ${className ?? ""}`}>
        Slot ads pregătit: <span className="font-semibold">{slot}</span>. Configurează `NEXT_PUBLIC_ADSENSE_CLIENT_ID`.
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-slate-200 bg-white/60 p-3 ${className ?? ""}`}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={clientId}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
