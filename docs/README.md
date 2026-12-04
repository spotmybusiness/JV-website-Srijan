# Jadavpur Vidyapith (`jadavpurvidyapith.ac.in`) — Developer & Agent Documentation

Welcome to the **Jadavpur Vidyapith** institutional web platform repository, built by **Spot My Business (SMB)** on **Next.js 16 + Cloudflare Workers + Supabase**.

This directory is the canonical onboarding guide for both **human engineers** and **AI coding agents**. Read this file and the project root specifications before making changes.

---

## 1. Documentation Map

| Document | Purpose |
| :--- | :--- |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Master technical specification, Cloudflare-only stack rules, legacy `.aspx` redirects, security guardrails, and database schema blueprint. |
| [DESIGN_AND_CONTENT.md](../DESIGN_AND_CONTENT.md) | Locked 5-color Blue & White palette, typography (`Playfair Display`, `Plus Jakarta Sans`, `Noto Sans Bengali`), Hero layout, and verified school seed data. |
| [docs/hero-reference.png](./hero-reference.png) | Visual reference layout for the full-bleed Hero section and floating pill navbar. |
| [docs/SETUP_AND_DEPLOYMENT.md](./SETUP_AND_DEPLOYMENT.md) | Local dev setup, environment variables, Supabase dashboard steps, Email OTP template setup, and Cloudflare Workers (`wrangler`) deployment. |
| [docs/DATABASE_AND_AUTH.md](./DATABASE_AND_AUTH.md) | Complete PostgreSQL schema (`0001`–`0005`), RLS policies, Storage buckets, Password + Email OTP MFA architecture, and Signed Upload URL workflow. |
| [docs/FRONTEND_AND_MEDIA.md](./FRONTEND_AND_MEDIA.md) | All routes, rendering modes, UI components, bilingual/accessibility preferences, Hero slideshow customization, and the 25+ photo slot registry. |
| [docs/CONTRIBUTING_AND_ROADMAP.md](./CONTRIBUTING_AND_ROADMAP.md) | Current Milestone 1 completion status, upcoming Phase 1B / Phase 2 / Phase 3 backlog, and pre-commit verification playbook. |

---

## 2. Architecture at a Glance

- **Framework:** Next.js `16.4.6` (App Router, strict TypeScript, Tailwind CSS v4, `lucide-react`, Zod `v4`).
- **Edge & Hosting (ZERO Vercel):** Deployed to **Cloudflare Workers** via `@opennextjs/cloudflare` (`1.20.x`) and `wrangler` (`4.x`), with R2 incremental caching (`NEXT_INC_CACHE_R2_BUCKET` -> `jv-next-cache`).
- **Database, Auth & File Storage:** **Supabase** (`@supabase/supabase-js` + `@supabase/ssr`) using PostgreSQL Row Level Security (RLS) directly — no Prisma or Drizzle ORM.
- **Two-Portion Product Design:**
  - **Portion 1 (`Take a Tour`):** Warm, editorial, photo-forward campus showcase (`/`, `/events`, `/events/[slug]`, `/infrastructure`, `/toppers`, `/faculty`, `/about`, `/about/headmaster`, `/admissions`, `/gallery`, `/activities`, `/alumni`, `/contact`).
  - **Portion 2 (`Official Portal`):** Authoritative institutional utility (`/portal`, `/notices`, `/tenders`, `/academics/calendar`, `/academics/rules`, `/admin/*`, `/teacher/login`, `/student/login`).
- **Pre-DB Local Fallback:** Public read helpers in `src/lib/data/queries.ts` check `isSupabaseConfigured()`. When Supabase env vars are absent, public pages fall back cleanly to curated school data in `src/lib/data/school-seed.ts`. Authenticated routes (`/admin/*`) never bypass live Supabase Auth.

---

## 3. Repository Structure

```text
JV-Web/
├── ARCHITECTURE.md                 # Non-negotiable technical rules & schema spec
├── DESIGN_AND_CONTENT.md           # Color palette, typography, Hero & seed spec
├── next.config.ts                  # initOpenNextCloudflareForDev(), CSP/security headers, .aspx redirects
├── open-next.config.ts             # r2IncrementalCache adapter config
├── wrangler.jsonc                  # Cloudflare Workers bindings (ASSETS, WORKER_SELF_REFERENCE, R2)
├── eslint.config.mjs               # ESLint 9 flat config (core-web-vitals + typescript)
├── .env.example                    # Required Supabase env var template (NO secrets committed)
├── docs/                           # Contributor & AI Agent docs (this folder)
├── public/
│   └── images/                     # Static photos (Hero banners, crest, infra, gallery, toppers, faculty)
├── supabase/
│   └── migrations/                 # Versioned SQL migrations 0001 through 0005
└── src/
    ├── proxy.ts                    # Next.js 16 network boundary (replaces middleware.ts)
    ├── types/database.ts           # Shared TypeScript interfaces for tables & roles
    ├── app/                        # App Router pages & Server Actions
    ├── components/
    │   ├── admin/                  # AdminLoginForm, MfaSetupClient, AdminNoticesClient
    │   ├── faculty/                # FacultyDirectoryClient (search + role filter)
    │   ├── home/                   # HeroSection (7-banner slideshow), EventsStrip, HomeTourChapters
    │   ├── layout/                 # UrgentAlertRibbon, SiteNavbar, AccessibilityDrawer, SiteFooter
    │   ├── portal/                 # NoticesBoardClient, RolePortalPreview
    │   ├── providers/              # PreferencesProvider (EN/বাংলা, A-/A/A+, High Contrast)
    │   ├── shared/                 # SchoolImagePlaceholder
    │   └── ui/                     # Base UI primitives (button, badge, card, input, textarea, label)
    └── lib/
        ├── auth/require-role.ts    # Server-only page & action guard (getUser + role + Email OTP MFA)
        ├── data/
        │   ├── school-seed.ts      # Verified school notices, toppers, faculty, events, UI_COPY
        │   └── queries.ts          # Stateless anon Supabase queries with seed fallback
        ├── media/placeholders.ts   # Central image & slideshow registry
        ├── supabase/
        │   ├── config.ts           # isSupabaseConfigured(), getPublicMediaUrl()
        │   ├── client.ts           # Browser Supabase client
        │   ├── server.ts           # Cookie-aware SSR client (for auth routes & actions ONLY)
        │   ├── admin.ts            # Service-role client (import 'server-only')
        │   └── proxy.ts            # Session cookie refresh & optimistic redirects for proxy.ts
        └── utils.ts                # cn(), IST date formatters, formatFileSize(), isDeadlineOpen()
```

---

## 4. Non-Negotiable Rules for Humans & AI Agents

1. **Zero Vercel / Edge Directives:**
   - NEVER install `@cloudflare/next-on-pages` or create `vercel.json`.
   - NEVER add `export const runtime = 'edge'` in any route, layout, or `proxy.ts`.
2. **Next.js 16 Conventions:**
   - Middleware lives at `src/proxy.ts` exporting `proxy(request: NextRequest)`. NEVER import `cookies()` from `next/headers` inside `src/proxy.ts` or `src/lib/supabase/proxy.ts`.
   - `params` and `searchParams` in App Router pages are `Promise<...>` — always `await` them.
3. **Auth & Secret Hygiene:**
   - NEVER call `supabase.auth.getSession()` on the server — always use `supabase.auth.getUser()`.
   - NEVER prefix `SUPABASE_SECRET_KEY` with `NEXT_PUBLIC_` or import `src/lib/supabase/admin.ts` inside `"use client"` components.
   - Public registration is disabled; Admin & Headmaster routes require Password + Email OTP MFA (`is_mfa_verified()` / `is_aal2()`).
4. **Preserve ISR on Public Pages:**
   - Do **not** call `cookies()` in `src/app/layout.tsx` or `src/lib/data/queries.ts`. Public read queries use a stateless `anon` client (`persistSession: false`) so `/`, `/notices`, `/events`, `/portal`, etc. stay ISR-cached on R2 (`revalidate = 300`).
   - All `/admin/*` pages MUST export `export const dynamic = 'force-dynamic'`.
5. **Large File Uploads:**
   - NEVER send >1 MB PDFs through Next.js Server Actions. Always mint a Supabase Signed Upload URL on the server, upload directly from browser -> `public-media`, then commit metadata via Server Action + `revalidatePath`.
6. **Before Committing Any Change:**
   - Run `npm run typecheck`, `npm run lint`, and `npm run cf:build` (see [CONTRIBUTING_AND_ROADMAP.md](./CONTRIBUTING_AND_ROADMAP.md)).
