"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";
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

async function isBlogPostingAllowed(userId: string) {
  const supabase = createClient();
  const [{ data: profile }, { data: approval }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase.from("blog_author_approvals").select("user_id").eq("user_id", userId).maybeSingle()
  ]);

  return Boolean(
    profile?.role === "admin" || profile?.role === "super_admin" || approval?.user_id
  );
}

export async function createBlogPostAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();

  const allowed = await isBlogPostingAllowed(user.id);
  if (!allowed) {
    return {
      ok: false,
      message: "Nu ai aprobare de publicare blog. Cere aprobare de la super admin."
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const bodyHtmlRaw = String(formData.get("body_html") ?? "").trim();
  const coverImageUrl = String(formData.get("cover_image_url") ?? "").trim();
  const countryId = Number(formData.get("country_id") ?? 0) || null;
  const cityId = Number(formData.get("city_id") ?? 0) || null;
  const statusInput = String(formData.get("status") ?? "published");
  const status = statusInput === "draft" ? "draft" : "published";

  if (!title || !subject || !bodyHtmlRaw) {
    return { ok: false, message: "Completează titlu, subiect și conținut." };
  }

  const bodyHtml = sanitizeBlogHtml(bodyHtmlRaw);
  const plain = stripHtml(bodyHtml);
  if (plain.length < 30) {
    return { ok: false, message: "Conținut prea scurt. Adaugă mai multe detalii." };
  }

  const { data, error } = await supabase
    .from("blog_posts")
    .insert({
      author_id: user.id,
      country_id: countryId,
      city_id: cityId,
      subject,
      title,
      body_html: bodyHtml,
      cover_image_url: coverImageUrl || null,
      status
    })
    .select("id,status")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/blog");
  revalidatePath(`/profile/${user.id}`);
  return {
    ok: true,
    message: data.status === "draft" ? "Draft salvat." : "Blog publicat.",
    postId: data.id
  };
}

export async function likeBlogPostAction(formData: FormData) {
  const user = await requireUser();
  const supabase = createClient();
  const postId = Number(formData.get("post_id") ?? 0);

  if (!postId) {
    return { ok: false, message: "Postare invalidă." };
  }

  const { data: post } = await supabase
    .from("blog_posts")
    .select("id,status")
    .eq("id", postId)
    .maybeSingle();

  if (!post || post.status !== "published") {
    return { ok: false, message: "Poți da like doar postărilor publicate." };
  }

  const { error } = await supabase.from("blog_post_likes").upsert(
    {
      post_id: postId,
      user_id: user.id
    },
    {
      onConflict: "post_id,user_id"
    }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/blog");
  revalidatePath(`/blog/${postId}`);
  return { ok: true, message: "Like adăugat." };
}

export async function uploadBlogImageAction(formData: FormData) {
  const user = await requireUser();
  const allowed = await isBlogPostingAllowed(user.id);

  if (!allowed) {
    return { ok: false, message: "Nu ai permisiune de upload imagini în blog." };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, message: "Lipsește SUPABASE_SERVICE_ROLE_KEY pentru upload server-side." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, message: "Fișier invalid." };
  }

  if (!file.type.startsWith("image/")) {
    return { ok: false, message: "Se acceptă doar imagini." };
  }

  if (file.size > 10 * 1024 * 1024) {
    return { ok: false, message: "Imagine prea mare (max 10MB)." };
  }

  const admin = createAdminClient();
  const cleanName = slugifyPart(file.name || "image");
  const path = `${user.id}/${Date.now()}-${cleanName || "image"}`;

  const bytes = await file.arrayBuffer();
  const { error: uploadError } = await admin.storage
    .from("blog-images")
    .upload(path, Buffer.from(bytes), {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false
    });

  if (uploadError) {
    return { ok: false, message: uploadError.message };
  }

  const { data } = admin.storage.from("blog-images").getPublicUrl(path);
  if (!data.publicUrl) {
    return { ok: false, message: "Nu am putut genera URL public pentru imagine." };
  }

  return { ok: true, message: "Imagine încărcată.", url: data.publicUrl };
}
