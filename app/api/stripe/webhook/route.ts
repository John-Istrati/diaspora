import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { getStripeServer } from "@/lib/marketplace/stripe";

export const runtime = "nodejs";

function parseListingIdFromSession(session: Stripe.Checkout.Session) {
  const raw = session.metadata?.listing_id;
  const id = Number(raw ?? 0);
  return Number.isFinite(id) && id > 0 ? id : 0;
}

function parseAuthorIdFromSession(session: Stripe.Checkout.Session) {
  const raw = session.metadata?.author_id ?? "";
  return String(raw).trim();
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const listingId = parseListingIdFromSession(session);
  const authorId = parseAuthorIdFromSession(session);
  if (!listingId || !authorId) return;

  const admin = createAdminClient();

  await admin.from("marketplace_payments").upsert(
    {
      listing_id: listingId,
      author_id: authorId,
      stripe_checkout_session_id: session.id,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      amount_cents: session.amount_total ?? 500,
      currency: (session.currency ?? "eur").toUpperCase(),
      payment_status: "paid"
    },
    { onConflict: "stripe_checkout_session_id" }
  );

  const { data: listing } = await admin
    .from("marketplace_listings")
    .select("id,status")
    .eq("id", listingId)
    .maybeSingle();

  if (!listing) return;

  if (["draft", "payment_pending", "rejected", "expired"].includes(listing.status)) {
    await admin
      .from("marketplace_listings")
      .update({ status: "under_review", moderation_reason: null })
      .eq("id", listingId);
  }
}

async function handleCheckoutExpired(session: Stripe.Checkout.Session) {
  const listingId = parseListingIdFromSession(session);
  const authorId = parseAuthorIdFromSession(session);
  if (!listingId || !authorId) return;

  const admin = createAdminClient();

  await admin.from("marketplace_payments").upsert(
    {
      listing_id: listingId,
      author_id: authorId,
      stripe_checkout_session_id: session.id,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      amount_cents: session.amount_total ?? 500,
      currency: (session.currency ?? "eur").toUpperCase(),
      payment_status: "expired"
    },
    { onConflict: "stripe_checkout_session_id" }
  );

  const { data: listing } = await admin
    .from("marketplace_listings")
    .select("id,status")
    .eq("id", listingId)
    .maybeSingle();

  if (!listing) return;

  if (listing.status === "payment_pending") {
    await admin
      .from("marketplace_listings")
      .update({ status: "draft", moderation_reason: "Sesiunea de plată a expirat." })
      .eq("id", listingId);
  }
}

async function handleChargeRefunded(charge: Stripe.Charge) {
  const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
  if (!paymentIntentId) return;

  const refundId = charge.refunds?.data?.[0]?.id ?? null;
  const admin = createAdminClient();

  await admin
    .from("marketplace_payments")
    .update({ payment_status: "refunded", refund_id: refundId })
    .eq("stripe_payment_intent_id", paymentIntentId);
}

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE !== "true") {
    return NextResponse.json({ ok: true, skipped: true });
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false, message: "Missing STRIPE_WEBHOOK_SECRET" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ ok: false, message: "Missing stripe-signature" }, { status: 400 });
  }

  const stripe = getStripeServer();
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Webhook signature invalid"
      },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.expired":
        await handleCheckoutExpired(event.data.object as Stripe.Checkout.Session);
        break;
      case "charge.refunded":
        await handleChargeRefunded(event.data.object as Stripe.Charge);
        break;
      default:
        break;
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Webhook processing failed"
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
