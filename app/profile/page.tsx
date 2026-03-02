import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export default async function ProfileIndexPage() {
  if (!hasSupabaseEnv()) {
    redirect("/ghid");
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user?.id) {
    redirect("/auth/login");
  }

  redirect(`/profile/${user.id}`);
}
