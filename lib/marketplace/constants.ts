import type { MarketplaceCategory, MarketplaceStatus } from "@/types/db";

export const MARKETPLACE_LISTING_FEE_EUR_CENTS = 500;

export const MARKETPLACE_CATEGORIES: Array<{ key: MarketplaceCategory; label: string }> = [
  { key: "sales", label: "Vânzări" },
  { key: "services", label: "Servicii" },
  { key: "jobs", label: "Joburi" },
  { key: "housing", label: "Cazare" },
  { key: "auto", label: "Auto" },
  { key: "community", label: "Comunitate" }
];

export const MARKETPLACE_STATUS_LABEL: Record<MarketplaceStatus, string> = {
  draft: "Draft",
  payment_pending: "În plată",
  under_review: "În review",
  published: "Publicat",
  rejected: "Respins",
  expired: "Expirat",
  removed: "Eliminat"
};

export const MARKETPLACE_REJECT_REASONS = [
  "Spam sau conținut duplicat",
  "Descriere insuficientă / neclară",
  "Conținut interzis conform reguli",
  "Date de contact invalide",
  "Anunț neconform cu categoria"
];
