import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type PageViewPayload = {
  path?: string;
  referrer?: string;
  sessionId?: string;
};

function safeTrim(input: unknown, max = 300) {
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
    const payload = (await request.json()) as PageViewPayload;
    const path = safeTrim(payload.path, 220);
    if (!path || !path.startsWith("/")) {
      return NextResponse.json({ ok: false, message: "Path invalid." }, { status: 400 });
    }

    const supabase = createClient();
    const admin = createAdminClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    const userAgent = safeTrim(request.headers.get("user-agent"), 400);
    const referrer = safeTrim(payload.referrer, 500);
    const sessionId = safeTrim(payload.sessionId, 120);

    await admin.from("page_view_events").insert({
      user_id: user?.id ?? null,
      session_id: sessionId,
      path,
      referrer,
      user_agent: userAgent
    });
  } catch {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  return NextResponse.json({ ok: true });
}
