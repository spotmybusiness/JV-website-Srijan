# Contributing Guide, Current Status & Roadmap

## 1. Current Project Status (Milestone 1 Complete)

### Implemented & Verified
- **Cloudflare Workers + OpenNext Scaffolding**: `wrangler.jsonc`, `open-next.config.ts` (`r2IncrementalCache`), `next.config.ts` (`initOpenNextCloudflareForDev()`, security headers, all legacy `.aspx` permanent redirects).
- **Versioned SQL Schema & RLS (`supabase/migrations/0001`–`0005`)**: 14 tables, `TIMESTAMPTZ`, explicit `ON DELETE` rules, indexes, `public-media` & `private-academics` Storage buckets, immutable `audit_logs` triggers, Class V–XII seed data, and Password + Email OTP MFA RPCs.
- **Portion 1 (`Take a Tour`)**: Homepage with 7-banner slideshow Hero + opaque center card, controllable `EVENTS` horizontal strip, `/events` & `/events/[slug]`, `/infrastructure`, `/toppers` (10 scholars including Swapnonil Nath), `/faculty` (searchable directory of all 51 members), `/about`, `/about/headmaster`, `/admissions`, `/gallery`, `/activities`, `/alumni`, `/contact`.
- **Portion 2 (`Official Portal` & Admin CMS)**: `/portal`, `/notices` (bilingual filterable board + inline PDF drawer), `/tenders`, `/academics/calendar` (`.ics` export), `/academics/rules`, `/admin/login`, `/admin/mfa-setup` (Email OTP), and `/admin/notices` (Signed Upload URL 5 MB PDF upload + `revalidatePath`).

---

## 2. Roadmap for Upcoming Work

### Phase 1B — Remaining Institutional CMS & Communications
1. **Resend Integration**:
   - Configure **Resend SMTP** in Supabase Auth so Admin Email OTPs bypass the 2-emails/hour built-in cap.
   - Implement server-validated contact form + rate limiting on `/contact`.
2. **Additional Admin CMS Routes** (all must use `requireRoleForPage(..., { requireMfa: true })` and `export const dynamic = 'force-dynamic'`):
   - `/admin/tenders` — Create/close tenders with PDF NIQ upload via Signed Upload URL.
   - `/admin/events` — Create/edit featured events & upload cover images to `public-media`.
   - `/admin/alert-ribbon` — Update `urgent_alert_ribbon` in `site_settings` + `revalidatePath('/')`.
   - `/admin/audit-logs` — Read-only viewer restricted strictly to `super_admin` & `headmaster`.
3. **Content & Media Completion**:
   - Replace remaining `src: null` slots in `src/lib/media/placeholders.ts` (Labs, Library, Computer Lab, remaining Gallery & Event photos).
   - Verify & replace `[Verify Date]` / `[Verify Office Number]` items in `src/lib/data/school-seed.ts` once confirmed by School Office.
   - Replace seed-only `SEED_FACULTY` and `SEED_TOPPERS` with live Supabase rows if managed dynamically from CMS.

### Phase 2 — Teacher Portal (`/teacher/*`)
- Build `/teacher/login` authentication (`teacher` role in `public.profiles`) and protected dashboard using `assignments` and `study_materials` tables + 60-second signed URLs on the `private-academics` bucket.

### Phase 3 — Student Portal (`/student/*`)
- Build `/student/login` authentication and class-scoped academic feed using `student_enrollments` so students only see assignments/materials for their enrolled `class_id`.

---

## 3. Pre-Commit Verification Playbook (For Contributors & Agents)

Before opening a PR or pushing to `main`, run every check below:

### 1. Clean WSL Sidecars (if adding images from Windows)
```bash
find public -name '*:Zone.Identifier' -delete
```

### 2. Static Security & Guardrail Checks
Ensure both commands print `ZERO_VIOLATIONS` and `ZERO_PROXY_HEADERS`:
```bash
grep -rnE "getSession\(|runtime\s*=\s*['\"]edge['\"]|@cloudflare/next-on-pages|vercel\.json|NEXT_PUBLIC_.*SECRET" src next.config.ts open-next.config.ts wrangler.jsonc package.json || echo "ZERO_VIOLATIONS"
grep -rn "next/headers" src/proxy.ts src/lib/supabase/proxy.ts || echo "ZERO_PROXY_HEADERS"
```

### 3. TypeScript, ESLint & Cloudflare Workers Build
```bash
npm run typecheck
npm run lint
npm run cf:build
```
Confirm `npm run cf:build` exits `0`, detects `ƒ Proxy (Middleware)` in the Next.js route summary, and outputs `.open-next/worker.js`.
