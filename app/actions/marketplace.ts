"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/server-helpers";
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_REJECT_REASONS,
  MARKETPLACE_STATUS_LABEL
} from "@/lib/marketplace/constants";
import { createMarketplaceCheckoutSession } from "@/lib/marketplace/checkout";
import { getStripeServer } from "@/lib/marketplace/stripe";
import { sanitizeBlogHtml, stripHtml } from "@/lib/blog/utils";

function slugifyPart(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

function parsePriceEurToCents(value: string) {
  const normalized = value.replace(/,/g, ".").trim();
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

function normalizePhone(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 40);
}

function looksLikeSpam(input: string) {
  const lower = input.toLowerCase();
  const linkMatches = lower.match(/(https?:\/\/|www\.)/g) ?? [];
  if (linkMatches.length > 3) {
    return true;
  }

  if (/(.)\1{7,}/.test(lower)) {
    return true;
  }

  const suspiciousKeywords = [
    "investitie garantata",
    "crypto giveaway",
    "castig rapid",
    "money transfer",
    "wire transfer",
    "western union"
  ];

  return suspiciousKeywords.some((keyword) => lower.includes(keyword));
}

export async function createMarketplaceListingDraftAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const descriptionRaw = String(formData.get("description_html") ?? "").trim();
  const priceEur = String(formData.get("price_eur") ?? "").trim();
  const countryId = Number(formData.get("country_id") ?? 0);
  const cityId = Number(formData.get("city_id") ?? 0);
  const contactPhone = normalizePhone(String(formData.get("contact_phone") ?? ""));

  if (!title || !category || !descriptionRaw || !countryId || !cityId || !priceEur) {
    return { ok: false, message: "Completează toate câmpurile obligatorii." };
  }

  if (!MARKETPLACE_CATEGORIES.some((item) => item.key === category)) {
    return { ok: false, message: "Categorie marketplace invalidă." };
  }

  const priceAmountCents = parsePriceEurToCents(priceEur);
  if (!priceAmountCents || priceAmountCents <= 0) {
    return { ok: false, message: "Preț invalid. Folosește un număr pozitiv." };
  }

  const descriptionHtml = sanitizeBlogHtml(descriptionRaw);
  const descriptionPlain = stripHtml(descriptionHtml);
  if (descriptionPlain.length < 30) {
    return { ok: false, message: "Descrierea este prea scurtă (minim 30 caractere utile)." };
  }
  if (looksLikeSpam(`${title} ${descriptionPlain}`)) {
    return {
      ok: false,
      message: "Anunțul pare spam (prea multe linkuri sau pattern-uri suspecte). Revizuiește textul."
    };
  }

  const [eligibility, draftRateLimit] = await Promise.all([
    supabase.rpc("can_publish_marketplace", { input_user: user.id }),
    supabase
      .from("marketplace_listings")
      .select("id", { head: true, count: "exact" })
      .eq("author_id", user.id)
      .gte("created_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
  ]);

  if (eligibility.error) {
    return { ok: false, message: eligibility.error.message };
  }

  if (!eligibility.data) {
    return {
      ok: false,
      message: "Poți publica anunțuri după confirmarea email-ului și după 24h de la crearea contului."
    };
  }

  if ((draftRateLimit.count ?? 0) >= 2) {
    return { ok: false, message: "Ai atins limita: maximum 2 anunțuri noi pe zi." };
  }

  const { data, error } = await supabase
    .from("marketplace_listings")
    .insert({
      author_id: user.id,
      country_id: countryId,
      city_id: cityId,
      category,
      title,
      description_html: descriptionHtml,
      price_amount_cents: priceAmountCents,
      price_currency: "EUR",
      contact_phone: contactPhone,
      status: "draft"
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/marketplace");
  revalidatePath(`/marketplace/${data.id}`);
  revalidatePath(`/profile/${user.id}`);
  return { ok: true, message: "Draft marketplace creat.", listingId: data.id };
}

export async function uploadMarketplaceImageAction(formData: FormData) {
  const user = await requireUser();

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, message: "Lipsește SUPABASE_SERVICE_ROLE_KEY pentru upload server-side." };
  }

  const listingId = Number(formData.get("listing_id") ?? 0);
  const file = formData.get("file");

  if (!listingId) {
    return { ok: false, message: "Anunț invalid." };
  }

  if (!(file instanceof File)) {
    return { ok: false, message: "Fișier invalid." };
  }

  if (!file.type.startsWith("image/")) {
    return { ok: false, message: "Se acceptă doar imagini." };
  }

  if (file.size > 10 * 1024 * 1024) {
    return { ok: false, message: "Imagine prea mare (max 10MB)." };
  }

  const supabase = createClient();
  const { data: listing, error: listingError } = await supabase
    .from("marketplace_listings")
    .select("id,author_id,status")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) return { ok: false, message: listingError.message };
  if (!listing || listing.author_id !== user.id) {
    return { ok: false, message: "Nu poți modifica acest anunț." };
  }

  if (!["draft", "rejected", "expired"].includes(listing.status)) {
    return {
      ok: false,
      message: "Imaginile pot fi modificate doar în draft/respins/expirat."
    };
  }

  const admin = createAdminClient();
  const cleanName = slugifyPart(file.name || "image");
  const path = `${user.id}/${listingId}/${Date.now()}-${cleanName || "image"}`;
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await admin.storage
    .from("marketplace-images")
    .upload(path, Buffer.from(bytes), {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false
    });

  if (uploadError) {
    return { ok: false, message: uploadError.message };
  }

  const { data: publicUrlData } = admin.storage.from("marketplace-images").getPublicUrl(path);
  const imageUrl = publicUrlData.publicUrl;

  const { data: lastPosition } = await admin
    .from("marketplace_listing_images")
    .select("position")
    .eq("listing_id", listingId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextPosition = (lastPosition?.position ?? -1) + 1;

  const { error: imageInsertError } = await admin.from("marketplace_listing_images").insert({
    listing_id: listingId,
    image_url: imageUrl,
    position: nextPosition
  });

  if (imageInsertError) {
    return { ok: false, message: imageInsertError.message };
  }

  revalidatePath(`/marketplace/${listingId}`);
  return { ok: true, message: "Imagine încărcată.", url: imageUrl };
}

export async function requestMarketplaceCheckoutAction(formData: FormData) {
  const user = await requireUser();
  const listingId = Number(formData.get("listing_id") ?? 0);

  if (!listingId) {
    return { ok: false, message: "Anunț invalid." };
  }

  try {
    const result = await createMarketplaceCheckoutSession({
      userId: user.id,
      listingId
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath(`/marketplace/${listingId}`);
    revalidatePath("/marketplace");
    return {
      ok: true,
      message: "Checkout Stripe inițiat.",
      checkoutUrl: result.checkoutUrl
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Nu am putut iniția checkout-ul."
    };
  }
}

export async function approveMarketplaceListingAction(formData: FormData) {
  const adminUser = await requireAdmin();
  const supabase = createClient();

  const listingId = Number(formData.get("listing_id") ?? 0);
  if (!listingId) {
    return { ok: false, message: "Anunț invalid." };
  }

  const { data: listing, error: listingError } = await supabase
    .from("marketplace_listings")
    .select("id,status")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) return { ok: false, message: listingError.message };
  if (!listing) return { ok: false, message: "Anunț inexistent." };

  if (listing.status !== "under_review") {
    return {
      ok: false,
      message: `Anunțul nu este în review (${MARKETPLACE_STATUS_LABEL[listing.status as keyof typeof MARKETPLACE_STATUS_LABEL]}).`
    };
  }

  const { error } = await supabase
    .from("marketplace_listings")
    .update({
      status: "published",
      moderation_reason: null,
      approved_by: adminUser.id,
      approved_at: new Date().toISOString()
    })
    .eq("id", listingId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/marketplace");
  revalidatePath("/admin/marketplace");
  revalidatePath(`/marketplace/${listingId}`);
  return { ok: true, message: "Anunț aprobat și publicat." };
}

export async function rejectMarketplaceListingAction(formData: FormData) {
  const adminUser = await requireAdmin();
  const supabase = createClient();
  const admin = createAdminClient();

  const listingId = Number(formData.get("listing_id") ?? 0);
  const reason = String(formData.get("reason") ?? "").trim();

  if (!listingId || !reason) {
    return { ok: false, message: "Anunț invalid sau motiv lipsă." };
  }

  if (
    reason.length < 4 ||
    (reason.length < 10 && !MARKETPLACE_REJECT_REASONS.some((item) => reason.startsWith(item)))
  ) {
    return { ok: false, message: "Adaugă un motiv mai clar pentru respingere." };
  }

  const { data: listing, error: listingError } = await supabase
    .from("marketplace_listings")
    .select("id,status")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) return { ok: false, message: listingError.message };
  if (!listing) return { ok: false, message: "Anunț inexistent." };

  if (listing.status !== "under_review" && listing.status !== "payment_pending") {
    return {
      ok: false,
      message: `Anunțul nu este în review/plată (${MARKETPLACE_STATUS_LABEL[listing.status as keyof typeof MARKETPLACE_STATUS_LABEL]}).`
    };
  }

  const { error: rejectError } = await supabase
    .from("marketplace_listings")
    .update({
      status: "rejected",
      moderation_reason: reason,
      approved_by: adminUser.id,
      approved_at: new Date().toISOString()
    })
    .eq("id", listingId);

  if (rejectError) {
    return { ok: false, message: rejectError.message };
  }

  const { data: payment } = await admin
    .from("marketplace_payments")
    .select("id,stripe_payment_intent_id,payment_status,refund_id")
    .eq("listing_id", listingId)
    .in("payment_status", ["paid", "created"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!payment || payment.payment_status !== "paid") {
    revalidatePath("/admin/marketplace");
    revalidatePath(`/marketplace/${listingId}`);
    return {
      ok: true,
      message: "Anunț respins. Nu există plată finalizată pentru refund."
    };
  }

  if (payment.refund_id) {
    revalidatePath("/admin/marketplace");
    return { ok: true, message: "Anunț respins. Refundul era deja efectuat." };
  }

  if (!payment.stripe_payment_intent_id) {
    return {
      ok: false,
      message: "Anunț respins, dar lipsește payment_intent pentru refund automat."
    };
  }

  try {
    const stripe = getStripeServer();
    const refund = await stripe.refunds.create({
      payment_intent: payment.stripe_payment_intent_id,
      reason: "requested_by_customer",
      metadata: {
        listing_id: String(listingId),
        moderation_reason: reason
      }
    });

    const { error: paymentUpdateError } = await admin
      .from("marketplace_payments")
      .update({
        payment_status: "refunded",
        refund_id: refund.id
      })
      .eq("id", payment.id);

    if (paymentUpdateError) {
      return { ok: false, message: paymentUpdateError.message };
    }

    revalidatePath("/admin/marketplace");
    revalidatePath(`/marketplace/${listingId}`);
    revalidatePath("/marketplace");
    return { ok: true, message: "Anunț respins și refund efectuat integral." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? `Anunț respins, dar refundul a eșuat: ${error.message}`
          : "Anunț respins, dar refundul a eșuat."
    };
  }
}

export async function removeMarketplaceListingAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const listingId = Number(formData.get("listing_id") ?? 0);
  if (!listingId) return { ok: false, message: "Anunț invalid." };

  const { error } = await supabase
    .from("marketplace_listings")
    .update({ status: "removed", moderation_reason: "Eliminat de moderatori" })
    .eq("id", listingId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/marketplace");
  revalidatePath("/admin/marketplace");
  revalidatePath(`/marketplace/${listingId}`);
  return { ok: true, message: "Anunț eliminat." };
}

export async function createMarketplaceReportAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const listingId = Number(formData.get("listing_id") ?? 0);
  const reason = String(formData.get("reason") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();

  if (!listingId || !reason) {
    return { ok: false, message: "Date de raportare invalide." };
  }

  const { error } = await supabase.from("marketplace_reports").insert({
    reporter_id: user.id,
    listing_id: listingId,
    reason,
    details: details || null
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/marketplace");
  revalidatePath(`/marketplace/${listingId}`);
  return { ok: true, message: "Raport trimis. Mulțumim!" };
}

export async function closeMarketplaceReportAction(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const reportId = Number(formData.get("report_id") ?? 0);
  if (!reportId) return { ok: false, message: "Raport invalid." };

  const { error } = await supabase
    .from("marketplace_reports")
    .update({ status: "closed" })
    .eq("id", reportId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/marketplace");
  return { ok: true, message: "Raport închis." };
}

export async function expireMarketplaceListingsAction() {
  await requireAdmin();
  const supabase = createClient();

  const { data, error } = await supabase.rpc("expire_marketplace_listings");
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/marketplace");
  revalidatePath("/admin/marketplace");
  return { ok: true, message: `Anunțuri expirate automat: ${data ?? 0}.` };
}
