# Diaspora Hub (MVP)

Diaspora Hub este un MVP pentru comunitățile românești din diaspora: forum geo-based pe țări/orașe, thread-uri de ajutor, comentarii, chat privat 1:1 și moderare.

## Stack

- Next.js App Router + TypeScript + TailwindCSS
- Supabase: Auth + Postgres + Realtime
- Deploy: Vercel

## Funcționalități MVP

- Signup/Login cu Supabase Auth
- Profil utilizator (nume, bio, țară, oraș, limbi)
- Landing cu selecție:
  - `Sunt în` (țară + oraș)
  - `Am nevoie de info despre` (țară)
- Directory țări/orașe cu:
  - nr. utilizatori înregistrați
  - nr. thread-uri active (30 zile)
  - latest activity
- Explore page cu filtre editabile
- City page cu categorii + search pe titlu + creare thread
- Thread page cu comentarii/replies (1 nivel), like, report, mesaj către autor
- Profile page cu thread-uri/comentarii și buton Mesaj
- Inbox cu chat realtime 1:1
- Admin page cu queue de report-uri + acțiuni (lock/remove/ban/verify)
- Super Admin dashboard:
  - management roluri (`user/admin/super_admin`)
  - health overview platformă (dark futuristic UI cu accent orange)
  - growth + traffic analytics (7d/30d)
  - monetization cockpit (AdSense readiness, impressions/clicks/CTR/revenue)
  - AI Ops Assistant (OpenAI/Claude prin API, doar super admin)
- Modul Blog comunitate:
  - listare + filtre (`țară`, `oraș`, `subiect`) + sortare performanță
  - postări rich text (copy/paste cu structură păstrată)
  - drag & drop imagini direct în editor
  - publicare controlată: doar autori aprobați de super admin
  - like-uri pe postări pentru metrici de performanță
- Marketplace local (MVP plătit):
  - anunțuri locale pe țară/oraș/categorie
  - flow: `draft -> payment_pending -> under_review -> published/rejected/expired`
  - taxă simbolică fixă 5 EUR prin Stripe Checkout
  - review admin înainte de publicare
  - refund automat integral la respingere
  - raportare marketplace + moderare dedicată în `/admin/marketplace`
- Pagină `Ghid` pentru onboarding noilor utilizatori
- Pagini de instrucțiuni detaliate:
  - `/admin/instructiuni`
  - `/super-admin/instructiuni`
- Pagină `Noutăți` cu snippeturi scurte auto-colectate din feed-uri web care menționează Moldova/Chișinău/moldoveni
- Recovery cont:
  - câmpuri `recovery_email` + `recovery_phone` în profil
  - `/auth/recover` + `/auth/update-password`
- Anti-spam:
  - limită utilizatori noi (<24h): 1 thread/zi, 5 comentarii/zi
  - limită mesaje/minut
  - email verification obligatoriu înainte de postare
  - auto-flag pentru pattern-uri spam

## Structură proiect

```txt
app/
  admin/page.tsx
  admin/instructiuni/page.tsx
  auth/
    login/page.tsx
    signup/page.tsx
    recover/page.tsx
    update-password/page.tsx
    callback/route.ts
  cities/[cityId]/page.tsx
  explore/page.tsx
  blog/page.tsx
  blog/create/page.tsx
  blog/[postId]/page.tsx
  inbox/page.tsx
  noutati/page.tsx
  profile/[id]/page.tsx
  super-admin/page.tsx
  super-admin/instructiuni/page.tsx
  threads/[threadId]/page.tsx
  actions/*.ts
components/
  admin/*
  blog/*
  chat/*
  forms/*
  layout/*
  profile/*
  super-admin/*
  threads/*
  ui/*
lib/
  ai/assistant.ts
  supabase/{client,server,middleware}.ts
  server-helpers.ts
supabase/
  migrations/202603010001_init.sql
  migrations/202603010006_blog_module.sql
  migrations/202603010007_monetization_analytics.sql
  migrations/202603010002_admin_welcome_seed.sql
  migrations/202603010003_news_items.sql
  seed.sql
scripts/
  seed.ts
```

## 1) Setup environment

Copiază `.env.example` în `.env.local`:

```bash
cp .env.example .env.local
```

Completează:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=...
CRON_SECRET=...
OPENAI_API_KEY=...          # opțional, pentru asistent super admin (ChatGPT)
OPENAI_MODEL=gpt-4.1-mini
ANTHROPIC_API_KEY=...       # opțional, pentru asistent super admin (Claude)
ANTHROPIC_MODEL=claude-3-7-sonnet-latest
NEXT_PUBLIC_ADSENSE_CLIENT_ID=...   # opțional, pentru readiness/integrare ads
NEXT_PUBLIC_ADSENSE_SLOT_BLOG_TOP=...
NEXT_PUBLIC_ADSENSE_SLOT_BLOG_INLINE=...
NEXT_PUBLIC_ADSENSE_SLOT_THREAD_INLINE=...
NEXT_PUBLIC_ENABLE_MARKETPLACE=true
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
STRIPE_LISTING_PRICE_ID_EUR=price_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=...  # opțional în MVP curent (checkout redirect server-side)
```

## 2) Creează proiect Supabase

1. Creează un proiect nou în Supabase.
2. Activează Email auth (și confirmare email) din Authentication settings.
3. Ia URL + anon key + service role key din Project Settings > API.
4. Rulează migrările SQL în ordine în SQL Editor:
   - `supabase/migrations/202603010001_init.sql`
   - `supabase/migrations/202603010002_admin_welcome_seed.sql`
   - `supabase/migrations/202603010003_news_items.sql`
   - `supabase/migrations/202603010004_profiles_avatar.sql`
   - `supabase/migrations/202603010005_super_admin_recovery.sql`
   - `supabase/migrations/202603010006_blog_module.sql`
   - `supabase/migrations/202603010007_monetization_analytics.sql`
   - `supabase/migrations/202603010009_marketplace_core.sql`
   - `supabase/migrations/202603010010_marketplace_rls_and_functions.sql`
   - `supabase/migrations/202603010011_marketplace_seed_optional.sql` (opțional)
   - `supabase/migrations/202603010008_john_istrati_blog_seed.sql` (opțional)
5. Rulează seed-ul minim:
   - variantă SQL: execută `supabase/seed.sql` în SQL Editor
   - variantă script:

```bash
npm run seed
```

## 3) Rulează local

```bash
npm install
npm run dev
```

App: [http://localhost:3000](http://localhost:3000)

## 4) Deploy pe Vercel

1. Push repo pe GitHub.
2. Import proiectul în Vercel.
3. Configurează Environment Variables în Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (URL-ul producție Vercel)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET`
   - `NEXT_PUBLIC_ENABLE_MARKETPLACE=true`
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_LISTING_PRICE_ID_EUR`
4. Deploy.
5. În Supabase Auth, adaugă URL-ul Vercel în redirect URLs.
6. Configurează cron (sau folosește `vercel.json` existent) pentru endpoint-uri:
   - `GET /api/cron/news-sync`
   - `GET /api/cron/marketplace-expire`
   - recomandat la 6 ore (`0 */6 * * *`)
   - marketplace expire rulează zilnic (`5 1 * * *`)
   - dacă ai `CRON_SECRET`, trimite `Authorization: Bearer <CRON_SECRET>`
7. În Stripe Dashboard:
   - configurează webhook endpoint: `https://<domeniu>/api/stripe/webhook`
   - subscribe la evenimente: `checkout.session.completed`, `checkout.session.expired`, `charge.refunded`

## Roluri admin / super admin

După ce ai conturile create în `auth.users`, setează roluri în SQL Editor:

```sql
update public.profiles
set role = 'super_admin'
where id = '<UUID-ul tău>';

update public.profiles
set role = 'admin'
where id = '<UUID admin>';
```

Alternativ, după ce ai minim un `super_admin`, folosește dashboard-ul `/super-admin` pentru role management.

## Analytics + monetizare

- Page view tracking este activat automat (client-side) către:
  - `POST /api/analytics/page-view`
- Evenimente monetizare (ads) pot fi trimise către:
  - `POST /api/analytics/ad-event`
- Datele ajung în:
  - `public.page_view_events`
  - `public.monetization_events`
- Vizibile exclusiv super admin în dashboard.

## RLS și securitate

Schema și politicile RLS sunt în:

- `supabase/migrations/202603010001_init.sql`

Acoperă:

- `profiles`: read public, update own/admin
- `threads/comments`: read active, edit own în 15 minute, admin moderate
- `messages`: doar participanții conversației
- `reports`: reporter + admin read, reporter create, admin close
- `bans`: admin only
- `city_ambassadors`: admin write, public read

## Note MVP

- Fără plăți, transferuri, escrow sau funcții financiare.
- UI este în română, structurată simplu pentru i18n ulterior.
- Dacă vrei onboarding i18n în next step, poți adăuga `next-intl` și fișiere de locale.
- Pentru „primul thread pentru toți”: după ce ai un user cu rol `admin`, intră în `/admin` și apasă `Generează Welcome Threads (toate orașele)`.
- Pentru noutăți automate: intră în `/admin` și apasă `Sincronizează noutăți acum`, apoi lasă cron-ul să ruleze periodic.
- Pentru recovery parolă:
  - utilizatorul completează `recovery_email`/`recovery_phone` în profil
  - folosește `/auth/recover` pentru inițiere reset
  - finalizează pe `/auth/update-password` după linkul de email.
