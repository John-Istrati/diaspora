import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { demoCities, demoCountries, demoProfiles, demoThreads } from "@/lib/demo-data";
import { hasSupabaseEnv } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import { MessageUserButton } from "@/components/chat/message-user-button";
import { ReportForm } from "@/components/threads/report-form";
import { formatDate, isUUID } from "@/lib/utils";

type ProfilePageProps = {
  params: { id: string };
};

function getInitials(displayName: string) {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  if (!hasSupabaseEnv()) {
    const profile = demoProfiles.find((item) => item.id === params.id) ?? demoProfiles[0];
    if (!profile) notFound();
    const country = demoCountries.find((item) => item.id === profile.country_id);
    const city = demoCities.find((item) => item.id === profile.city_id);
    const userThreads = demoThreads.filter((item) => item.author_id === profile.id);
    const demoAvatar = (profile as { avatar_url?: string | null }).avatar_url;

    return (
      <div className="space-y-5">
        <Card className="space-y-3">
          <div className="flex items-center gap-3">
            {demoAvatar ? (
              <img
                src={demoAvatar}
                alt={`Avatar ${profile.display_name}`}
                className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
                {getInitials(profile.display_name)}
              </div>
            )}
            <h1 className="text-2xl font-semibold">
              {profile.display_name}
              {profile.is_verified ? " ✓" : ""}
            </h1>
          </div>
          <p className="text-sm text-slate-600">
            {city?.name}, {country?.name}
          </p>
          <p className="text-slate-700">{profile.bio}</p>
          <p className="text-sm text-slate-600">Limbi: {profile.languages.join(", ")}</p>
          <p className="text-sm text-slate-500">Membru din {formatDate(profile.created_at)}</p>
        </Card>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Thread-uri recente</h2>
          <div className="space-y-2">
            {userThreads.map((thread) => (
              <Card key={thread.id}>
                <Link href={`/threads/${thread.id}`} className="font-medium text-primary hover:underline">
                  {thread.title}
                </Link>
                <p className="text-xs text-slate-500">{formatDate(thread.created_at)}</p>
              </Card>
            ))}
            {!userThreads.length && <Card>Fără thread-uri.</Card>}
          </div>
        </section>
      </div>
    );
  }

  if (!isUUID(params.id)) notFound();

  const supabase = createClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  const profileQuery = await supabase
    .from("profiles")
    .select("id,display_name,bio,avatar_url,country_id,city_id,languages,is_verified,role,created_at")
    .eq("id", params.id)
    .maybeSingle();
  const setupError = profileQuery.error?.message ?? null;

  if (setupError) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Profil</h1>
        <Card className="space-y-2">
          <p className="text-sm font-medium text-ruby">Setup incomplet în Supabase.</p>
          <p className="text-sm text-slate-700">
            Rulează migration + seed în SQL Editor pentru a activa profilurile.
          </p>
          <p className="text-xs text-slate-500">Detaliu tehnic: {setupError}</p>
        </Card>
      </div>
    );
  }

  let profile = profileQuery.data;

  // If owner profile is missing (usually users created before migration), bootstrap it automatically.
  if (!profile && user?.id === params.id) {
    const fallbackName =
      (typeof user.user_metadata?.display_name === "string" && user.user_metadata.display_name.trim()) ||
      user.email?.split("@")[0] ||
      "Membru";

    await supabase.from("profiles").upsert({
      id: user.id,
      display_name: fallbackName,
      languages: ["Română"]
    });

    const refetch = await supabase
      .from("profiles")
      .select("id,display_name,bio,avatar_url,country_id,city_id,languages,is_verified,role,created_at")
      .eq("id", params.id)
      .maybeSingle();
    profile = refetch.data;
  }

  if (!profile) {
    notFound();
  }

  const isOwner = user?.id === profile.id;

  const [
    { data: country },
    { data: city },
    { data: userThreads },
    { data: userComments },
    { data: userMarketplaceListings },
    { data: countries },
    { data: cities },
    { data: recoveryContacts }
  ] = await Promise.all([
    profile.country_id
      ? supabase.from("countries").select("id,name").eq("id", profile.country_id).maybeSingle()
      : Promise.resolve({ data: null }),
    profile.city_id
      ? supabase.from("cities").select("id,name").eq("id", profile.city_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("threads")
      .select("id,title,created_at,status")
      .eq("author_id", profile.id)
      .neq("status", "removed")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("comments")
      .select("id,thread_id,body,created_at,status")
      .eq("author_id", profile.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("marketplace_listings")
      .select("id,title,status,created_at")
      .eq("author_id", profile.id)
      .in("status", isOwner ? ["draft", "payment_pending", "under_review", "published", "rejected", "expired"] : ["published"])
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("countries").select("id,name,code").order("name"),
    supabase.from("cities").select("id,country_id,name,lat,lng").order("name"),
    isOwner
      ? supabase.from("profiles").select("recovery_email,recovery_phone").eq("id", profile.id).maybeSingle()
      : Promise.resolve({ data: null })
  ]);

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={`Avatar ${profile.display_name}`}
                className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
                {getInitials(profile.display_name)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-semibold">
                {profile.display_name}
                {profile.is_verified ? " ✓" : ""}
              </h1>
              <p className="text-sm text-slate-600">
                {city?.name ?? "Oraș necunoscut"}
                {country?.name ? `, ${country.name}` : ""}
              </p>
            </div>
          </div>
          {!isOwner && user ? <MessageUserButton targetUserId={profile.id} /> : null}
        </div>

        <p className="text-slate-700">{profile.bio || "Fără bio"}</p>
        <p className="text-sm text-slate-600">Limbi: {(profile.languages ?? ["Română"]).join(", ")}</p>
        <p className="text-sm text-slate-500">Membru din {formatDate(profile.created_at)}</p>
        {isOwner ? (
          <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 text-sm text-slate-600">
            <p className="font-semibold text-slate-800">Recovery contacte</p>
            <p className="mt-1">Email: {recoveryContacts?.recovery_email ?? "nesetat"}</p>
            <p>Telefon: {recoveryContacts?.recovery_phone ?? "nesetat"}</p>
          </div>
        ) : null}

        {!isOwner && user ? <ReportForm targetType="user" targetId={profile.id} /> : null}
      </Card>

      {isOwner ? (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Editează profilul</h2>
          <ProfileEditForm profile={profile} countries={countries ?? []} cities={cities ?? []} />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Thread-uri recente</h2>
        <div className="space-y-2">
          {userThreads?.map((thread) => (
            <Card key={thread.id}>
              <Link href={`/threads/${thread.id}`} className="font-medium text-primary hover:underline">
                {thread.title}
              </Link>
              <p className="text-xs text-slate-500">{formatDate(thread.created_at)}</p>
            </Card>
          ))}
          {!userThreads?.length && <Card>Fără thread-uri.</Card>}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Comentarii recente</h2>
        <div className="space-y-2">
          {userComments?.map((comment) => (
            <Card key={comment.id}>
              <p className="line-clamp-2 text-sm text-slate-700">{comment.body}</p>
              <Link href={`/threads/${comment.thread_id}`} className="text-sm text-primary hover:underline">
                Vezi thread
              </Link>
            </Card>
          ))}
          {!userComments?.length && <Card>Fără comentarii.</Card>}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Anunțuri marketplace</h2>
        <div className="space-y-2">
          {userMarketplaceListings?.map((listing) => (
            <Card key={listing.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link href={`/marketplace/${listing.id}`} className="font-medium text-primary hover:underline">
                    {listing.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Status: {listing.status} • {formatDate(listing.created_at)}
                  </p>
                </div>
              </div>
            </Card>
          ))}
          {!userMarketplaceListings?.length && <Card>Fără anunțuri marketplace.</Card>}
        </div>
      </section>
    </div>
  );
}
