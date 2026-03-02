import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createMarketplaceCheckoutSession } from "@/lib/marketplace/checkout";

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE !== "true") {
    return NextResponse.json({ ok: false, message: "Marketplace disabled." }, { status: 404 });
  }

  if (!hasSupabaseEnv()) {
    return NextResponse.json({ ok: false, message: "Supabase env missing" }, { status: 400 });
  }

  let body: { listingId?: number };
  try {
    body = (await request.json()) as { listingId?: number };
  } catch {
    return NextResponse.json({ ok: false, message: "Body invalid." }, { status: 400 });
  }

  const listingId = Number(body.listingId ?? 0);
  if (!listingId) {
    return NextResponse.json({ ok: false, message: "listingId invalid." }, { status: 400 });
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await createMarketplaceCheckoutSession({
      userId: user.id,
      listingId,
      requestOrigin: new URL(request.url).origin
    });

    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      checkoutUrl: result.checkoutUrl,
      sessionId: result.sessionId
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Checkout init failed"
      },
      { status: 500 }
    );
  }
}
