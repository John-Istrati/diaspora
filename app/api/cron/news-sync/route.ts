import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { syncNewsSnippets } from "@/lib/news/sync";

function isAuthorized(request: Request) {
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret) return true;

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret") ?? "";

  return bearer === configuredSecret || querySecret === configuredSecret;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  if (!hasSupabaseEnv()) {
    return NextResponse.json({ ok: false, message: "Supabase env missing" }, { status: 400 });
  }

  try {
    const stats = await syncNewsSnippets();
    return NextResponse.json({ ok: true, stats });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Sync failed"
      },
      { status: 500 }
    );
  }
}
