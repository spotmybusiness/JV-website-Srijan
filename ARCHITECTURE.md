# Jadavpur Vidyapith — Technical Architecture & Guardrails

## 1. Project Identity & Domain Strategy
- **Client:** Jadavpur Vidyapith (Estd. 1957, Kolkata — Govt.-sponsored Co-Ed Higher Secondary School, Bengali & English Medium).
- **Agency:** Spot My Business (SMB).
- **Primary Domain:** `https://jadavpurvidyapith.ac.in` (registered via ERNET India, DNS & WAF managed exclusively on Cloudflare).
- **Legacy Domains:** `jadavpurvidyapith.in` is being retired; `jadavpurvidyapith.org` ownership is pending recovery.
- **Redirect Readiness:** `next.config.ts` MUST pre-wire permanent redirects (`permanent: true`) for all legacy `.aspx` paths:
  - `/Default.aspx` -> `/`
  - `/glance.aspx` -> `/about`
  - `/vision.aspx` -> `/about#vision`
  - `/facilities.aspx` -> `/infrastructure`
  - `/hm.aspx` -> `/about/headmaster`
  - `/faculty.aspx` -> `/faculty`
  - `/admission.aspx` -> `/admissions`
  - `/rules.aspx` -> `/academics/rules`
  - `/toppers.aspx` -> `/toppers`
  - `/topper.aspx` -> `/toppers`
  - `/notice.aspx` -> `/notices`
  - `/events.aspx` -> `/events`
  - `/tender.aspx` -> `/tenders`
  - `/gallery.aspx` -> `/gallery`
  - `/activities.aspx` -> `/activities`
  - `/alumni.aspx` -> `/alumni`
  - `/membership.aspx` -> `/alumni/membership`
  - `/contact.aspx` -> `/contact`
  - Catch-all `/:slug*.aspx` -> `/`
- Set `metadataBase: new URL('https://jadavpurvidyapith.ac.in')` in root `src/app/layout.tsx`.

## 2. Locked Tech Stack (Cloudflare-Only + Supabase Option A)
- **Framework:** Next.js 16 (`>=16.4.5`, App Router) + TypeScript (strict mode).
- **Hosting & Edge (ZERO VERCEL):** Cloudflare Workers via `@opennextjs/cloudflare` (`>=1.20`) + `wrangler` (`>=4`).
  - `open-next.config.ts` MUST use `r2IncrementalCache` (`NEXT_INC_CACHE_R2_BUCKET`) for ISR & `revalidatePath`.
  - `wrangler.jsonc` MUST set `"compatibility_date": "2026-11-01"`, `"compatibility_flags": ["nodejs_compat"]`, `ASSETS`, `WORKER_SELF_REFERENCE` service binding, and `NEXT_INC_CACHE_R2_BUCKET` R2 bucket binding (`"bucket_name": "jv-next-cache"`).
  - Call `initOpenNextCloudflareForDev()` inside `next.config.ts`.
- **Database, Auth & File Storage:** Supabase (PostgreSQL + `@supabase/supabase-js` + `@supabase/ssr`).
  - Environment variables:
    - `NEXT_PUBLIC_SUPABASE_URL`
    - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
    - `SUPABASE_SECRET_KEY` (server-only)
  - **Local Pre-DB Fallback Rule:** Public read pages (`/`, `/notices`, `/events`, `/events/[slug]`, `/portal`) MUST check `isSupabaseConfigured()`. When Supabase env vars are not yet populated in `.env.local`, render curated starter data from `src/lib/data/school-seed.ts` with a subtle dev-only indicator so local UI previews never crash. Once env vars exist, query Supabase directly. Authenticated routes (`/admin/*`) MUST always require live Supabase Auth (never bypass auth with mock data).
- **Validation:** Zod (strict server-side validation for every Server Action and route input).
- **UI & Styling:** Tailwind CSS + `shadcn/ui` + `lucide-react`. Native English & UTF-8 Bengali typography via `next/font/google` (`Playfair Display` for display headlines, `Plus Jakarta Sans` for UI/body, `Noto Sans Bengali` for Bengali).
- **Email:** Resend (wired in Phase 1 Prompt 2 for `/contact`).

## 3. Strictly Forbidden Patterns (Do Not Generate)
1. **NO `@cloudflare/next-on-pages`** (deprecated) and **NO `vercel.json`**.
2. **NO `export const runtime = 'edge'`** in any route or layout (`@opennextjs/cloudflare` manages the runtime).
3. **NO Prisma or Drizzle ORM** in Phase 1 (use `@supabase/supabase-js` directly so PostgreSQL RLS enforces permissions natively).
4. **NO `supabase.auth.getSession()` on the server** — ALWAYS verify identity with `supabase.auth.getUser()` or `getClaims()`.
5. **NO `cookies()` from `next/headers` inside `proxy.ts`** — read/write cookies strictly via `NextRequest` / `NextResponse` in `proxy.ts`.
6. **NO secret keys prefixed with `NEXT_PUBLIC_`** and **NEVER** import `SUPABASE_SECRET_KEY` into any `"use client"` component.
7. **NO passing >1 MB PDF uploads directly through Next.js Server Actions** — use a Server Action to validate metadata and mint a Supabase Storage **Signed Upload URL**, upload directly from browser -> Supabase Storage, then commit the DB row via Server Action.
8. **NO public user self-registration** — disable public sign-ups; accounts are provisioned internally and Admin/Headmaster accounts require free TOTP Authenticator App MFA (`aal2`).

## 4. Security & Authorization Architecture
- **Defense-in-Depth:** `proxy.ts` refreshes auth cookies and performs optimistic redirects for `/admin/*`, `/teacher/*`, `/student/*`. Every authenticated page MUST export `export const dynamic = 'force-dynamic'`. Every Server Action MUST independently verify `getUser()` + `profiles.role` + `profiles.is_active` + `aal2` MFA (for admin/headmaster roles) via `src/lib/auth/require-role.ts`.
- **Database RLS:** Enable `ROW LEVEL SECURITY` on EVERY table in `public`.
- **Upload Sandboxing:** Allow only `application/pdf`, `image/jpeg`, `image/png`, `image/webp` (max 5 MB for PDFs, 2 MB for images). Generate randomized UUID storage paths (`notices/YYYY/MM/<uuid>.pdf`).
  - Bucket `public-media` (public read, admin/headmaster write): notices, tenders, events, gallery, faculty/topper photos.
  - Bucket `private-academics` (private, 60-second Signed URLs only): Phase 2/3 teacher study materials & assignments.
- **Security Headers:** Configure strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin` in `next.config.ts`.

## 5. Future-Proof Database Schema (`/supabase/migrations/*.sql`)
Version ALL schema, RLS, index, and trigger definitions inside `/supabase/migrations/`. Use `TIMESTAMPTZ` (IST-safe) and explicit `ON DELETE` rules on every foreign key.

### Core Tables (Create All 12 in `0001_initial_schema.sql`)
1. `profiles` — `id UUID PK REFERENCES auth.users(id) ON DELETE CASCADE`, `full_name TEXT NOT NULL`, `role TEXT CHECK (role IN ('super_admin','headmaster','office_admin','teacher','student')) NOT NULL`, `medium TEXT CHECK (medium IN ('bengali','english','both')) DEFAULT 'both'`, `is_active BOOLEAN DEFAULT true`, `created_at TIMESTAMPTZ DEFAULT now()`.
2. `classes` — `id UUID PK`, `grade INT CHECK (grade BETWEEN 5 AND 12) NOT NULL`, `stream TEXT CHECK (stream IN ('general','science','arts','commerce')) DEFAULT 'general'`, `section TEXT NOT NULL`, `medium TEXT CHECK (medium IN ('bengali','english')) NOT NULL`, `display_name TEXT NOT NULL`.
3. `notices` — `id UUID PK`, `title_en TEXT NOT NULL`, `title_bn TEXT`, `body_en TEXT`, `body_bn TEXT`, `category TEXT CHECK (category IN ('general','admission','exam','holiday','urgent')) NOT NULL`, `target_class_ids UUID[]` (null/empty = whole school), `attachment_path TEXT`, `attachment_size_bytes INT`, `is_pinned BOOLEAN DEFAULT false`, `published_at TIMESTAMPTZ DEFAULT now()`, `expires_at TIMESTAMPTZ`, `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `updated_at TIMESTAMPTZ DEFAULT now()`.
4. `tenders` — `id UUID PK`, `reference_no TEXT NOT NULL`, `title_en TEXT NOT NULL`, `title_bn TEXT`, `submission_deadline TIMESTAMPTZ NOT NULL`, `attachment_path TEXT NOT NULL`, `status TEXT CHECK (status IN ('open','closed','archived')) DEFAULT 'open'`, `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at TIMESTAMPTZ DEFAULT now()`.
5. `events` — `id UUID PK`, `slug TEXT UNIQUE NOT NULL`, `title_en TEXT NOT NULL`, `title_bn TEXT`, `summary_en TEXT NOT NULL`, `summary_bn TEXT`, `description_en TEXT`, `description_bn TEXT`, `category TEXT CHECK (category IN ('academic','cultural','sports','ceremony','media','holiday')) DEFAULT 'academic'`, `audience TEXT CHECK (audience IN ('all','secondary','higher_secondary','parents','alumni')) DEFAULT 'all'`, `starts_at TIMESTAMPTZ NOT NULL`, `ends_at TIMESTAMPTZ`, `location TEXT`, `cover_image_path TEXT`, `is_featured BOOLEAN DEFAULT true`, `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at TIMESTAMPTZ DEFAULT now()`.
6. `toppers` — `id UUID PK`, `student_name TEXT NOT NULL`, `exam_type TEXT CHECK (exam_type IN ('madhyamik','hs')) NOT NULL`, `exam_year INT NOT NULL`, `state_rank INT`, `percentage NUMERIC(5,2)`, `message TEXT`, `photo_path TEXT`.
7. `faculty` — `id UUID PK`, `full_name TEXT NOT NULL`, `designation TEXT NOT NULL`, `department TEXT NOT NULL`, `medium TEXT CHECK (medium IN ('bengali','english','both')) DEFAULT 'both'`, `qualification TEXT`, `photo_path TEXT`, `sort_order INT DEFAULT 100`, `is_active BOOLEAN DEFAULT true`.
8. `site_settings` — `key TEXT PK`, `value JSONB NOT NULL`, `updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `updated_at TIMESTAMPTZ DEFAULT now()`.
9. `assignments` *(Phase 2)* — `id UUID PK`, `teacher_id UUID REFERENCES profiles(id) ON DELETE SET NULL`, `class_id UUID REFERENCES classes(id) ON DELETE RESTRICT`, `subject TEXT NOT NULL`, `title TEXT NOT NULL`, `instructions TEXT`, `file_path TEXT`, `due_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ DEFAULT now()`.
10. `study_materials` *(Phase 2)* — `id UUID PK`, `teacher_id UUID REFERENCES profiles(id) ON DELETE SET NULL`, `class_id UUID REFERENCES classes(id) ON DELETE RESTRICT`, `subject TEXT NOT NULL`, `title TEXT NOT NULL`, `file_path TEXT NOT NULL`, `created_at TIMESTAMPTZ DEFAULT now()`.
11. `student_enrollments` *(Phase 3)* — `id UUID PK`, `student_id UUID REFERENCES profiles(id) ON DELETE CASCADE`, `class_id UUID REFERENCES classes(id) ON DELETE RESTRICT`, `academic_year INT NOT NULL`, `roll_number TEXT NOT NULL`, `UNIQUE (student_id, academic_year)`.
12. `audit_logs` — `id UUID PK`, `actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL`, `action TEXT NOT NULL`, `table_name TEXT NOT NULL`, `record_id UUID`, `old_data JSONB`, `new_data JSONB`, `created_at TIMESTAMPTZ DEFAULT now()`.
    - Attach `SECURITY DEFINER` PostgreSQL triggers on `notices`, `tenders`, `events`, `site_settings`, and `profiles`.
    - RLS: `super_admin` and `headmaster` SELECT only; NO direct INSERT/UPDATE/DELETE from client roles.

### Required Indexes
- `notices (published_at DESC)`, `notices (category)`, GIN index on `notices (target_class_ids)`.
- `tenders (submission_deadline DESC, status)`.
- `events (starts_at ASC)`, `events (slug)`.
- `profiles (role, is_active)`.
- `student_enrollments (student_id, class_id, academic_year)`.

## 6. Two-Portion Website Sitemap & Folder Structure
- **Portion 1 — Take a Tour (Visual Showcase & Dedicated Pages):**
  - `/` (Hero + Controllable Events Horizontal Strip + Impact Bar + Photo-Rich Tour Chapters + Official Portal Preview)
  - `/events` & `/events/[slug]` (All events + dedicated page for every event card)
  - `/infrastructure` (Campus buildings, labs, library, playground)
  - `/toppers` (Madhyamik & HS Merit Rankers archive)
  - `/faculty` (Department/medium filterable teachers directory)
  - `/about` & `/about/headmaster` (School at a Glance, Vision, Headmaster's Desk)
  - `/admissions` (Admission procedure, streams, eligibility, checklists)
  - `/activities` & `/gallery` (Student life, cultural/sports programs, photo albums, YouTube highlights)
  - `/alumni` & `/alumni/membership`
  - `/contact`
- **Portion 2 — Official Portal (Institutional Utility & Role Logins):**
  - `/portal` (Ultra-professional institutional hub: 4-Role Login Cards + Notices + Tenders + Academic Calendar + Rules)
  - `/notices` (Bilingual filterable Notice Board + mobile-first inline PDF viewer)
  - `/tenders` (Government Tenders register with live IST Open/Closed status)
  - `/academics/calendar` (Filterable Academic Calendar with `.ics` export)
  - `/academics/rules` (Rules & Regulations)
  - `/admin/*` (`login`, `mfa-setup`, `notices`, `tenders`, `events`, `alert-ribbon`, `audit-logs` — Admin & Headmaster CMS)
  - `/teacher/*` (Phase 2 protected portal + `/teacher/login` entry)
  - `/student/*` (Phase 3 protected portal + `/student/login` entry)