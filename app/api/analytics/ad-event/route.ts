import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type AdEventPayload = {
  eventType?: "ad_impression" | "ad_click" | "ad_revenue";
  slot?: string;
  path?: string;
  adNetwork?: string;
  value?: number;
  metadata?: Record<string, unknown>;
};

function safeTrim(input: unknown, max = 220) {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (!value) return null;
  return value.slice(0, max);
}

export async function POST(request: Request) {
  if (!hasSupabaseEnv() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  try {
    const payload = (await request.json()) as AdEventPayload;
    const eventType = payload.eventType;
    if (!eventType || !["ad_impression", "ad_click", "ad_revenue"].includes(eventType)) {
      return NextResponse.json({ ok: false, message: "Event invalid." }, { status: 400 });
    }

    const path = safeTrim(payload.path, 220);
    const slot = safeTrim(payload.slot, 120);
    const adNetwork = safeTrim(payload.adNetwork, 80);
    const value = typeof payload.value === "number" ? payload.value : null;

    const supabase = createClient();
    const admin = createAdminClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    await admin.from("monetization_events").insert({
      user_id: user?.id ?? null,
      event_type: eventType,
      ad_network: adNetwork,
      slot,
      path,
      value,
      metadata: payload.metadata ?? {}
    });
  } catch {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  return NextResponse.json({ ok: true });
}
