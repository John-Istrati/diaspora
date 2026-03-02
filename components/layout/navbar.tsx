import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { SignOutButton } from "@/components/forms/sign-out-button";

export async function Navbar() {
  const marketplaceEnabled = process.env.NEXT_PUBLIC_ENABLE_MARKETPLACE === "true";

  if (!hasSupabaseEnv()) {
    return (
      <header className="sticky top-0 z-20 border-b border-white/70 bg-white/75 backdrop-blur-xl">
        <div className="dh-ribbon" />
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="text-lg font-semibold tracking-tight text-ink">
            Diaspora Hub
          </Link>
          <nav className="flex items-center gap-2 text-sm text-slate-700 md:gap-3">
            <Link href="/explore" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
              Explorează
            </Link>
            <Link href="/ghid" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
              Ghid
            </Link>
            <Link href="/noutati" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
              Noutăți
            </Link>
            <Link href="/blog" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
              Blog
            </Link>
            {marketplaceEnabled ? (
              <Link
                href="/marketplace"
                className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary"
              >
                Marketplace
              </Link>
            ) : null}
            <span className="rounded-full bg-amber-100/80 px-2.5 py-1 text-xs font-semibold text-amber-800">
              Demo mode (fără Supabase)
            </span>
          </nav>
        </div>
      </header>
    );
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
    : { data: null as { role: string } | null };
  const isAdmin = profile?.role === "admin" || profile?.role === "super_admin";
  const isSuperAdmin = profile?.role === "super_admin";

  return (
    <header className="sticky top-0 z-20 border-b border-white/70 bg-white/75 backdrop-blur-xl">
      <div className="dh-ribbon" />
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 md:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight text-ink">
          Diaspora Hub
        </Link>

        <nav className="flex items-center gap-2 text-sm text-slate-700 md:gap-3">
          <Link href="/explore" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
            Explorează
          </Link>
          <Link href="/ghid" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
            Ghid
          </Link>
          <Link href="/noutati" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
            Noutăți
          </Link>
          <Link href="/blog" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
            Blog
          </Link>
          {marketplaceEnabled ? (
            <Link href="/marketplace" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
              Marketplace
            </Link>
          ) : null}
          {user ? (
            <>
              <Link href="/inbox" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
                Inbox
              </Link>
              <Link href="/profile" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
                Profil
              </Link>
              {isAdmin ? (
                <Link href="/admin" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
                  Admin
                </Link>
              ) : null}
              {isSuperAdmin ? (
                <Link
                  href="/super-admin"
                  className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary"
                >
                  Super Admin
                </Link>
              ) : null}
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/auth/login" className="rounded-full px-3 py-1.5 hover:bg-slate-100/80 hover:text-primary">
                Intră în cont
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-full bg-primary px-3 py-1.5 font-semibold text-white shadow-sm hover:bg-blue-800"
              >
                Înregistrare
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
