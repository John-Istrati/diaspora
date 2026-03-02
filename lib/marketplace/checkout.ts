import { createAdminClient, createClient } from "@/lib/supabase/server";
import { MARKETPLACE_LISTING_FEE_EUR_CENTS } from "@/lib/marketplace/constants";
import { getSiteUrl, getStripeServer } from "@/lib/marketplace/stripe";

type CheckoutResult =
  | { ok: true; checkoutUrl: string; sessionId: string }
  | { ok: false; message: string };

type CreateCheckoutArgs = {
  userId: string;
  listingId: number;
  requestOrigin?: string;
};

const ALLOWED_SOURCE_STATUSES = ["draft", "rejected", "expired"];

export async function createMarketplaceCheckoutSession({
  userId,
  listingId,
  requestOrigin
}: CreateCheckoutArgs): Promise<CheckoutResult> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, message: "Lipsește SUPABASE_SERVICE_ROLE_KEY pentru checkout." };
  }

  if (!process.env.STRIPE_LISTING_PRICE_ID_EUR) {
    return { ok: false, message: "Lipsește STRIPE_LISTING_PRICE_ID_EUR în environment." };
  }

  const supabase = createClient();
  const admin = createAdminClient();

  const [{ data: listing, error: listingError }, eligibility, checkoutRateLimit] = await Promise.all([
    supabase
      .from("marketplace_listings")
      .select("id,author_id,status,title")
      .eq("id", listingId)
      .maybeSingle(),
    supabase.rpc("can_publish_marketplace", { input_user: userId }),
    admin
      .from("marketplace_payments")
      .select("id", { head: true, count: "exact" })
      .eq("author_id", userId)
      .gte("created_at", new Date(Date.now() - 10 * 60 * 1000).toISOString())
  ]);

  if (listingError) {
    return { ok: false, message: listingError.message };
  }

  if (!listing || listing.author_id !== userId) {
    return { ok: false, message: "Anunțul nu a fost găsit." };
  }

  if (!ALLOWED_SOURCE_STATUSES.includes(listing.status)) {
    return {
      ok: false,
      message: "Anunțul trebuie să fie în draft/respins/expirat înainte de checkout."
    };
  }

  if (eligibility.error) {
    return { ok: false, message: eligibility.error.message };
  }

  if (!eligibility.data) {
    return {
      ok: false,
      message: "Poți publica după confirmarea email-ului și după 24h de la crearea contului."
    };
  }

  if ((checkoutRateLimit.count ?? 0) >= 1) {
    return {
      ok: false,
      message: "Ai inițiat recent un checkout. Încearcă din nou peste câteva minute."
    };
  }

  const stripe = getStripeServer();
  const siteUrl = getSiteUrl(requestOrigin);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: process.env.STRIPE_LISTING_PRICE_ID_EUR, quantity: 1 }],
    success_url: `${siteUrl}/marketplace/${listingId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/marketplace/${listingId}?checkout=cancelled`,
    metadata: {
      listing_id: String(listingId),
      author_id: userId,
      flow: "marketplace_listing_fee"
    },
    client_reference_id: `marketplace-${listingId}-${userId}`,
    payment_intent_data: {
      metadata: {
        listing_id: String(listingId),
        author_id: userId
      }
    }
  });

  if (!session.url) {
    return { ok: false, message: "Checkout indisponibil temporar." };
  }

  const paymentInsert = await admin.from("marketplace_payments").insert({
    listing_id: listingId,
    author_id: userId,
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id:
      typeof session.payment_intent === "string" ? session.payment_intent : null,
    amount_cents: MARKETPLACE_LISTING_FEE_EUR_CENTS,
    currency: "EUR",
    payment_status: "created"
  });

  if (paymentInsert.error) {
    return { ok: false, message: paymentInsert.error.message };
  }

  const listingUpdate = await admin
    .from("marketplace_listings")
    .update({ status: "payment_pending", moderation_reason: null })
    .eq("id", listingId)
    .eq("author_id", userId);

  if (listingUpdate.error) {
    return { ok: false, message: listingUpdate.error.message };
  }

  return {
    ok: true,
    checkoutUrl: session.url,
    sessionId: session.id
  };
}
