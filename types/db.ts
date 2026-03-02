export type Role = "user" | "admin" | "super_admin";
export type ThreadCategory =
  | "travel"
  | "documents"
  | "housing"
  | "jobs"
  | "health"
  | "community"
  | "other";
export type ThreadStatus = "open" | "locked" | "removed";
export type CommentStatus = "active" | "removed";
export type ReportTargetType = "thread" | "comment" | "user";
export type BlogPostStatus = "draft" | "published" | "removed";
export type MarketplaceCategory =
  | "sales"
  | "services"
  | "jobs"
  | "housing"
  | "auto"
  | "community";
export type MarketplaceStatus =
  | "draft"
  | "payment_pending"
  | "under_review"
  | "published"
  | "rejected"
  | "expired"
  | "removed";
export type MarketplacePaymentStatus = "created" | "paid" | "refunded" | "failed" | "expired";

export interface Country {
  id: number;
  name: string;
  code: string;
}

export interface City {
  id: number;
  country_id: number;
  name: string;
  lat: number | null;
  lng: number | null;
}

export interface Profile {
  id: string;
  display_name: string;
  bio: string | null;
  avatar_url?: string | null;
  recovery_email?: string | null;
  recovery_phone?: string | null;
  country_id: number | null;
  city_id: number | null;
  languages: string[];
  is_verified: boolean;
  role: Role;
  created_at: string;
}

export interface Thread {
  id: number;
  author_id: string;
  location_country_id: number;
  location_city_id: number;
  interest_country_id: number;
  category: ThreadCategory;
  title: string;
  body: string;
  status: ThreadStatus;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  last_activity_at: string;
}

export interface Comment {
  id: number;
  thread_id: number;
  author_id: string;
  parent_comment_id: number | null;
  body: string;
  status: CommentStatus;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: number;
  author_id: string;
  country_id: number | null;
  city_id: number | null;
  subject: string;
  title: string;
  body_html: string;
  cover_image_url: string | null;
  status: BlogPostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceListing {
  id: number;
  author_id: string;
  country_id: number;
  city_id: number;
  category: MarketplaceCategory;
  title: string;
  description_html: string;
  price_amount_cents: number;
  price_currency: "EUR";
  contact_phone: string | null;
  status: MarketplaceStatus;
  moderation_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}
