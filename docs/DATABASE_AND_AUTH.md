# Database Schema, RLS, Email OTP MFA & Storage Pipeline

All PostgreSQL schema definitions, indexes, Row Level Security (RLS) policies, triggers, and seed rows are versioned in `supabase/migrations/`. Every timestamp uses `TIMESTAMPTZ` (IST-safe), every foreign key specifies an explicit `ON DELETE` rule, and RLS is enabled on **100% of tables in `public`**.

---

## 1. Migrations Overview

| File | Purpose |
| :--- | :--- |
| `0001_initial_schema.sql` | Creates the 12 core institutional tables, indexes, and `set_updated_at()` triggers. |
| `0002_rls_and_storage_policies.sql` | Enables RLS across all 12 tables, creates helper functions, and creates `public-media` & `private-academics` Storage buckets + object policies. |
| `0003_audit_triggers.sql` | Adds immutable `SECURITY DEFINER` audit logging on `notices`, `tenders`, `events`, `site_settings`, and `profiles`. |
| `0004_seed_classes.sql` | Seeds Class V–XII Bengali & English Medium sections + default `urgent_alert_ribbon` in `site_settings`. |
| `0005_email_otp_mfa.sql` | Adds `admin_password_challenges`, `admin_mfa_sessions`, Email OTP verification RPCs, unified `is_mfa_verified()` / `is_aal2()`, and safe 1-user superuser bootstrap. |

---

## 2. Database Tables Reference (14 Tables)

### Core & Phase 1 Tables (`0001_initial_schema.sql`)
1. **`profiles`** — `id UUID PK -> auth.users(id) ON DELETE CASCADE`, `full_name`, `role` (`super_admin`, `headmaster`, `office_admin`, `teacher`, `student`), `medium` (`bengali`, `english`, `both`), `is_active`, `created_at`.
2. **`classes`** — `id UUID PK`, `grade` (`5..12`), `stream` (`general`, `science`, `arts`, `commerce`), `section`, `medium` (`bengali`, `english`), `display_name`, `UNIQUE (grade, stream, section, medium)`.
3. **`notices`** — `id UUID PK`, `title_en`, `title_bn`, `body_en`, `body_bn`, `category` (`general`, `admission`, `exam`, `holiday`, `urgent`), `target_class_ids UUID[]`, `attachment_path`, `attachment_size_bytes` (`<= 5242880`), `is_pinned`, `published_at`, `expires_at`, `created_by -> profiles(id) ON DELETE SET NULL`, `updated_at`.
4. **`tenders`** — `id UUID PK`, `reference_no`, `title_en`, `title_bn`, `submission_deadline`, `attachment_path`, `status` (`open`, `closed`, `archived`), `created_by -> profiles(id) ON DELETE SET NULL`, `created_at`.
5. **`events`** — `id UUID PK`, `slug UNIQUE`, `title_en`, `title_bn`, `summary_en`, `summary_bn`, `description_en`, `description_bn`, `category` (`academic`, `cultural`, `sports`, `ceremony`, `media`, `holiday`), `audience` (`all`, `secondary`, `higher_secondary`, `parents`, `alumni`), `starts_at`, `ends_at`, `location`, `cover_image_path`, `is_featured`, `created_by -> profiles(id) ON DELETE SET NULL`, `created_at`.
6. **`toppers`** — `id UUID PK`, `student_name`, `exam_type` (`madhyamik`, `hs`), `exam_year`, `state_rank`, `percentage NUMERIC(5,2)`, `message`, `photo_path`.
7. **`faculty`** — `id UUID PK`, `full_name`, `designation`, `department`, `medium`, `qualification`, `photo_path`, `sort_order`, `is_active`.
8. **`site_settings`** — `key TEXT PK`, `value JSONB`, `updated_by -> profiles(id) ON DELETE SET NULL`, `updated_at`.
9. **`assignments`** *(Phase 2)* — `id UUID PK`, `teacher_id -> profiles(id) ON DELETE SET NULL`, `class_id -> classes(id) ON DELETE RESTRICT`, `subject`, `title`, `instructions`, `file_path`, `due_at`, `created_at`.
10. **`study_materials`** *(Phase 2)* — `id UUID PK`, `teacher_id -> profiles(id) ON DELETE SET NULL`, `class_id -> classes(id) ON DELETE RESTRICT`, `subject`, `title`, `file_path`, `created_at`.
11. **`student_enrollments`** *(Phase 3)* — `id UUID PK`, `student_id -> profiles(id) ON DELETE CASCADE`, `class_id -> classes(id) ON DELETE RESTRICT`, `academic_year`, `roll_number`, `UNIQUE (student_id, academic_year)`.
12. **`audit_logs`** — `id UUID PK`, `actor_id -> profiles(id) ON DELETE SET NULL`, `action`, `table_name`, `record_id`, `old_data JSONB`, `new_data JSONB`, `created_at`.
    - Populated exclusively by `public.log_audit_event()` (`SECURITY DEFINER`).
    - Protected against `UPDATE`/`DELETE` via `trg_audit_logs_immutable`.
    - Readable only by `super_admin` and `headmaster` after MFA verification.

### Email OTP MFA Tables (`0005_email_otp_mfa.sql`)
13. **`admin_password_challenges`** — `user_id UUID PK -> profiles(id) ON DELETE CASCADE`, `verified_at`, `expires_at` (15-minute window bridging Password -> Email OTP).
14. **`admin_mfa_sessions`** — `(user_id, session_id)` PK (`user_id -> profiles(id) ON DELETE CASCADE`), `verified_at`, `expires_at` (12-hour session-bound MFA state).

---

## 3. Defense-in-Depth Auth & Email OTP MFA Flow

### Layer 1: Next.js 16 Network Proxy (`src/proxy.ts` + `src/lib/supabase/proxy.ts`)
- Runs on matched paths (excluding static assets).
- Reads/writes cookies **strictly** via `request.cookies` and `NextResponse` (NEVER `cookies()` from `next/headers`).
- Calls `supabase.auth.getUser()` (NEVER `getSession()`).
- Optimistically redirects unauthenticated visitors away from `/admin/*` (except `/admin/login`), `/teacher/*` (except `/teacher/login`), and `/student/*` (except `/student/login`).

### Layer 2: Password + Email OTP Two-Factor Flow
Why Email OTP instead of QR TOTP: Admin & Headmaster users requested a frictionless 2-step flow using their official inbox without installing/scanning QR authenticator apps.

```text
/admin/login
  1. supabase.auth.signInWithPassword({ email, password })
  2. supabase.rpc('is_mfa_verified') -> if already true for current session_id, go to /admin/notices
  3. supabase.rpc('record_admin_password_step')
       -> verifies active role in public.profiles + 'password' method in auth.jwt()->'amr'
       -> stores 15-minute challenge in public.admin_password_challenges
  4. supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
       -> sends numeric OTP email (requires {{ .Token }} in Supabase Magic Link template)
  5. Redirect -> /admin/mfa-setup?sent=1

/admin/mfa-setup
  6. User enters 6-digit email OTP
  7. supabase.auth.verifyOtp({ email, token, type: 'email' })
  8. supabase.rpc('complete_admin_email_otp_step')
       -> verifies unexpired admin_password_challenges row + 'otp'/'email' AMR in auth.jwt()->'amr'
       -> upserts 12-hour row in public.admin_mfa_sessions bound to session_id
       -> deletes consumed password challenge
  9. Redirect -> /admin/notices
```

### Layer 3: Server Components, Server Actions & Database RLS
- **`src/lib/auth/require-role.ts`**:
  - `requireRoleForPage(allowedRoles, options)` and `verifyRoleForAction(allowedRoles, options)` independently verify:
    1. `supabase.auth.getUser()`
    2. Active row in `public.profiles` matching `allowedRoles`
    3. `supabase.rpc('is_mfa_verified')` (falls back to `getAuthenticatorAssuranceLevel()` `aal2` if RPC is absent)
- **PostgreSQL RLS (`0002` + `0005`)**:
  - `public.is_verified_admin()` calls `has_active_role(ARRAY['super_admin','headmaster','office_admin']) AND is_aal2()`.
  - `0005_email_otp_mfa.sql` updates `is_aal2()` to delegate to `is_mfa_verified()`, so all RLS policies across `notices`, `tenders`, `events`, `profiles`, `audit_logs`, and `storage.objects` enforce the 2-factor check directly inside Postgres.

---

## 4. Storage Buckets & Signed Notice PDF Upload Pipeline

- **`public-media`** (Public read, `is_verified_admin()` write): Max 5 MB; allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
- **`private-academics`** (Private, 60-second signed URLs for Phase 2/3 teacher study materials & assignments).

### Notice PDF Upload Flow (`src/app/admin/notices/actions.ts`)
To prevent >1 MB binary payloads from hitting Next.js Server Action limits on Workers:
1. Client validates file type (`application/pdf`) and size (`<= 5 MB`), then calls `createNoticeUploadUrlAction`.
2. Server Action verifies role + MFA, validates metadata with Zod, generates randomized path `notices/YYYY/MM/<uuid>.pdf`, and returns a Supabase Storage Signed Upload URL (`createSignedUploadUrl`).
3. Browser uploads directly to Supabase Storage via `uploadToSignedUrl(...)`.
4. Client calls `publishNoticeAction` to validate and insert the row in `public.notices` and runs `revalidatePath('/notices')`, `revalidatePath('/')`, and `revalidatePath('/portal')`.
