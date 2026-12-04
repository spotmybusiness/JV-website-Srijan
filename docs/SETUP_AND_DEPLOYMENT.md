# Setup, Supabase Configuration & Cloudflare Deployment

## 1. Prerequisites
- **Node.js**: `v22+` (verified on `v26.13.1`) and **npm** `11+`
- **Supabase Project** (free tier works out of the box)
- **Cloudflare Account** with Workers & R2 enabled (`jv-next-cache` bucket for production deploy)

---

## 2. Quick Local Preview (No Database Required)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000`.

When `.env.local` is missing or contains placeholder values, `isSupabaseConfigured()` (`src/lib/supabase/config.ts`) returns `false` and all public pages (`/`, `/portal`, `/notices`, `/events`, `/tenders`, `/toppers`, `/faculty`) automatically render curated data from `src/lib/data/school-seed.ts`.

---

## 3. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` (never commit `.env.local` — it is gitignored):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
SUPABASE_SECRET_KEY=sb_secret_your_service_role_key_here
```

> **Security Rule:** `SUPABASE_SECRET_KEY` is strictly server-only (`src/lib/supabase/admin.ts`). Never expose it via a `NEXT_PUBLIC_` variable or import `admin.ts` in client components.

---

## 4. Supabase Project Setup (Required for `/admin/*` & Live CMS)

### Step A — Run All 5 SQL Migrations in Order
Open **Supabase Dashboard -> SQL Editor** and execute each file in `/supabase/migrations/` sequentially:
1. `0001_initial_schema.sql` — Creates all 12 core tables, `TIMESTAMPTZ` columns, `ON DELETE` constraints, and indexes.
2. `0002_rls_and_storage_policies.sql` — Enables RLS on all 12 tables, creates helper functions, and configures `public-media` & `private-academics` Storage buckets.
3. `0003_audit_triggers.sql` — Attaches append-only `SECURITY DEFINER` audit triggers (`audit_logs`).
4. `0004_seed_classes.sql` — Seeds Classes V–XII (Bengali & English Medium) and the default `urgent_alert_ribbon` setting.
5. `0005_email_otp_mfa.sql` — Sets up Password + Email OTP 2-Factor Auth tables/RPCs (`admin_password_challenges`, `admin_mfa_sessions`, `is_mfa_verified()`, `record_admin_password_step()`, `complete_admin_email_otp_step()`) and updates `is_aal2()`.

### Step B — Provision Your Initial Super Admin User
Public user registration is disabled. Create your first admin account in **Supabase Dashboard -> Authentication -> Users -> Add user** (email + password, auto-confirm enabled).

- If `public.profiles` is empty and only 1 user exists in `auth.users` when you run `0005_email_otp_mfa.sql`, it automatically inserts that user as `'super_admin'`.
- For additional staff accounts (`super_admin`, `headmaster`, `office_admin`), insert their `auth.users.id` into `public.profiles`:
  ```sql
  INSERT INTO public.profiles (id, full_name, role, medium, is_active)
  VALUES ('<auth-user-uuid>', 'Full Name', 'headmaster', 'both', true)
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, is_active = true;
  ```

### Step C — Configure Email OTP Template (Critical!)
Supabase `signInWithOtp` sends a clickable Magic Link by default unless the email template contains `{{ .Token }}`.

1. Go to **Supabase Dashboard -> Authentication -> Email Templates -> Magic Link**.
2. Update the template body to include `{{ .Token }}`:
   ```html
   <h2>Jadavpur Vidyapith Admin Verification Code</h2>
   <p>Enter this one-time verification code to complete your Admin Portal sign-in:</p>
   <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">{{ .Token }}</p>
   <p>If you did not request this login, you can ignore this email.</p>
   ```
3. *(Production Recommendation)* Supabase's built-in emailer has a strict free-tier rate limit (~2 emails/hour). Once ready for production staff usage, connect **Resend SMTP** under **Authentication -> Notifications -> SMTP Settings**.

---

## 5. NPM Scripts & Cloudflare Workers Build

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `next dev` | Local Next.js dev server with `initOpenNextCloudflareForDev()` |
| `build` | `next build` | Standard Next.js production build |
| `typecheck` | `tsc --noEmit` | Strict TypeScript verification |
| `lint` | `eslint .` | ESLint 9 flat config check (`core-web-vitals` + `typescript`) |
| `cf:build` | `opennextjs-cloudflare build` | Compiles Next.js + OpenNext adapter to `.open-next/worker.js` |
| `cf:preview` | `opennextjs-cloudflare build && opennextjs-cloudflare preview` | Runs the compiled Worker locally inside Wrangler/Miniflare |
| `cf:deploy` | `opennextjs-cloudflare build && opennextjs-cloudflare deploy` | Deploys Worker + static assets to Cloudflare Workers |
| `cf:typegen` | `wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts` | Generates Cloudflare binding TypeScript types |

### Cloudflare Configuration (`wrangler.jsonc` & `open-next.config.ts`)
- **`wrangler.jsonc`**:
  - `compatibility_date`: `"2026-11-01"`
  - `compatibility_flags`: `["nodejs_compat"]`
  - `assets`: `.open-next/assets` bound as `ASSETS`
  - `services`: `WORKER_SELF_REFERENCE` -> `"jadavpurvidyapith-web"`
  - `r2_buckets`: `NEXT_INC_CACHE_R2_BUCKET` -> `"jv-next-cache"`
- **`open-next.config.ts`**: Uses `r2IncrementalCache` so `export const revalidate = 300` and `revalidatePath(...)` persist ISR pages in R2.
- **Before first `cf:deploy`**: Create the R2 bucket (`npx wrangler r2 bucket create jv-next-cache`) and set production secrets (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) in Cloudflare Workers Secrets / Variables.

### Security Headers & Legacy `.aspx` Redirects (`next.config.ts`)
`next.config.ts` enforces on all routes (`/(.*)`):
- Strict `Content-Security-Policy` (`frame-ancestors 'none'`, allowing `'self'`, `https://*.supabase.co`, YouTube embeds, `blob:`/`data:`)
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

All 18 legacy `.aspx` endpoints (`/Default.aspx`, `/notice.aspx`, `/toppers.aspx`, `/hm.aspx`, etc.) plus a catch-all `/:legacy(.*\\.aspx)` permanently redirect (`308`) to their modern routes.
