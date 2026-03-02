import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/server-helpers";
import { Card } from "@/components/ui/card";
import { BlogCreateForm } from "@/components/blog/blog-create-form";

export default async function BlogCreatePage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Scrie blog</h1>
        <Card>
          <p className="text-sm text-slate-600">Funcția este disponibilă după conectarea Supabase.</p>
        </Card>
      </div>
    );
  }

  const user = await requireUser();
  const supabase = createClient();
  const [{ data: profile }, { data: approval }, countriesRes, citiesRes] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("blog_author_approvals").select("user_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("countries").select("id,name").order("name"),
    supabase.from("cities").select("id,country_id,name").order("name")
  ]);

  const canWrite = Boolean(
    profile?.role === "admin" || profile?.role === "super_admin" || approval?.user_id
  );

  if (!canWrite) {
    redirect("/blog");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold">Scrie blog nou</h1>
        <p className="text-sm text-slate-600">
          Suportă copy/paste formatat și drag & drop pentru imagini direct în text.
        </p>
      </div>

      <BlogCreateForm countries={countriesRes.data ?? []} cities={citiesRes.data ?? []} />
    </div>
  );
}
