# Frontend Architecture, Routes, Design System & Photo Registry

## 1. Complete Route Inventory

### Portion 1 — Take a Tour (Visual Showcase & Campus Pages)
| Route | Caching | Key File(s) | Description |
| :--- | :--- | :--- | :--- |
| `/` | ISR (`5m`) | `src/app/page.tsx`, `HeroSection.tsx`, `EventsStrip.tsx`, `HomeTourChapters.tsx` | Full-bleed 7-banner Hero slideshow, controllable Events strip, Impact bar, Infrastructure bento grid, Board Toppers spotlight, Faculty preview, Campus Life mosaic, Official Portal callout. |
| `/events` | Dynamic / Search | `src/app/events/page.tsx` | Category-filterable events & media highlights directory. |
| `/events/[slug]` | ISR + SSG (`5m`) | `src/app/events/[slug]/page.tsx` | Dedicated rich detail page for every event card (`generateStaticParams`). |
| `/infrastructure` | ISR (`5m`) | `src/app/infrastructure/page.tsx` | Campus buildings, labs, library, ICT lab, and playground (`#main-building`, `#science-labs`, `#library`, `#computer-lab`, `#playground`). |
| `/toppers` | ISR (`5m`) | `src/app/toppers/page.tsx` | Full archive of 10 Madhyamik & HS merit rankers including Swapnonil Nath (IIT Kharagpur). |
| `/faculty` | ISR (`5m`) | `src/app/faculty/page.tsx`, `FacultyDirectoryClient.tsx` | Searchable & filterable directory of all 51 faculty and staff portraits. |
| `/about` | ISR (`5m`) | `src/app/about/page.tsx` | School at a Glance & `#vision` section. |
| `/about/headmaster` | ISR (`5m`) | `src/app/about/headmaster/page.tsx` | Headmaster's Desk (Sri Partha Pratim Baidya, M.A. Triple, B.Ed.). |
| `/admissions` | ISR (`5m`) | `src/app/admissions/page.tsx` | Class V & Class XI admission streams and document checklists. |
| `/gallery` | ISR (`5m`) | `src/app/gallery/page.tsx` | Campus photo mosaic & official YouTube link. |
| `/activities` | ISR (`5m`) | `src/app/activities/page.tsx` | Co-curricular & cultural activities index. |
| `/alumni`, `/alumni/membership` | ISR (`5m`) | `src/app/alumni/...` | Alumni homecoming & membership info. |
| `/contact` | ISR (`5m`) | `src/app/contact/page.tsx` | Campus office hours, address & directions (Resend form planned in Phase 1B). |

### Portion 2 — Official Portal & Protected Role Portals
| Route | Caching | Key File(s) | Description |
| :--- | :--- | :--- | :--- |
| `/portal` | ISR (`5m`) | `src/app/portal/page.tsx` | Hub with 4 Role Login Cards (Admin, Headmaster, Teacher, Student), statutory utility links, and latest circulars. |
| `/notices` | ISR (`5m`) | `src/app/notices/page.tsx`, `NoticesBoardClient.tsx` | Bilingual Notice Board with category/class filters, search, and inline PDF preview drawer. |
| `/tenders` | ISR (`5m`) | `src/app/tenders/page.tsx` | Government tenders register with live IST Open/Closed calculation (`isDeadlineOpen`). |
| `/academics/calendar` | ISR (`5m`) | `src/app/academics/calendar/page.tsx` | Academic calendar with one-click `.ics` export. |
| `/academics/rules` | ISR (`5m`) | `src/app/academics/rules/page.tsx` | School rules & code of conduct. |
| `/admin/login` | `force-dynamic` | `src/app/admin/login/page.tsx`, `AdminLoginForm.tsx` | Password login for `?role=admin` or `?role=headmaster` + Email OTP dispatch. |
| `/admin/mfa-setup` | `force-dynamic` | `src/app/admin/mfa-setup/page.tsx`, `MfaSetupClient.tsx` | 6-digit Email OTP verification step + missing-profile diagnostic helper. |
| `/admin/notices` | `force-dynamic` | `src/app/admin/notices/page.tsx`, `AdminNoticesClient.tsx`, `actions.ts` | Protected bilingual notice publisher with direct browser-to-Supabase 5 MB PDF upload. |
| `/teacher/login`, `/student/login` | Static | `RolePortalPreview.tsx` | Phase 2 & Phase 3 portal entry placeholders. |

---

## 2. Design System, Typography & Accessibility

### Color Palette (`src/app/globals.css`)
- `--jv-clouds`: `#FFF8E7` (Warm cream canvas accents, highlight panels)
- `--jv-clear-skies`: `#8CC1E9` (Sky blue badges, accents, hover highlights)
- `--jv-deep-ocean`: `#12284B` (Primary institutional navy, overlays, header/footer)
- `--jv-blueberry`: `#0055A0` (Primary royal blue CTAs & focus rings)
- `--jv-bluebird`: `#438BC4` (Secondary borders & subtle blue accents)
- `--jv-white`: `#FFFFFF` (Crisp white surfaces)

### Fonts (`src/app/layout.tsx`)
Loaded via `next/font/google` without calling `cookies()` on the server:
- `Playfair Display` (`--font-playfair` / `.font-editorial`)
- `Plus Jakarta Sans` (`--font-jakarta`)
- `Noto Sans Bengali` (`--font-noto-bengali` / `.font-bengali`)

### Bilingual & Accessibility State (`PreferencesProvider.tsx`)
Uses `useSyncExternalStore` (with deterministic server snapshots `'en'`, `'md'`, `false`) so switching between `EN | বাংলা`, font sizes (`A- / A / A+`), or High Contrast mode persists in `localStorage` + cookies without hydration mismatches or breaking ISR.

### Customizing the Hero Section (`src/components/home/HeroSection.tsx`)
- **Background Overlay Darkness:** Line 68 (`bg-gradient-to-b from-[#12284B]/60 via-[#12284B]/30 to-[#12284B]/65`).
- **Center Card Opacity & Blur:** Line 84 (`bg-[#12284B]/30` and `backdrop-blur-md`).
- **Slideshow Timing:** Line 28 (`4800` ms interval across `HERO_SLIDESHOW_IMAGES`).

---

## 3. Photo & Placeholder System (`src/lib/media/placeholders.ts`)

Every image slot renders via `<SchoolImagePlaceholder />` (`src/components/shared/SchoolImagePlaceholder.tsx`). When `src` is `null`, it displays an architectural blue blueprint placeholder showing the slot ID and recommended dimensions. When `src` is populated (e.g. `'/images/...'`), it renders `next/image` (`unoptimized: true` for Cloudflare compatibility).

### Currently Wired Real Photos (`public/images/`)
- **Hero Slideshow (`HERO_SLIDESHOW_IMAGES`)**: `/images/home-hero-banner-1.jpg` through `/images/home-hero-banner-7.jpg`
- **School Crest (`SCHOOL_CREST_EMBLEM`)**: `/images/Jadavpur_Vidyapith_Logo.jpg` (rendered in circular white badge when `variant="crest"`)
- **Infrastructure**: `INFRA_MAIN_BUILDING` (`/images/INFRA_MAIN_BUILDING.jpg`), `INFRA_PLAYGROUND` (`/images/INFRA_PLAYGROUND.jpg`)
- **Headmaster**: `FACULTY_HEADMASTER` (`/images/FACULTY_HEADMASTER.jpg`)
- **Gallery**: `GALLERY_CLASSROOM_ENGAGEMENT` (`/images/GALLERY_CLASSROOM_ENGAGEMENT.jpg`)
- **Events**: `EVENT_EDUCATION_EMINENCE_2022` (`/images/home-hero-banner-4.jpg`)
- **Toppers (`public/images/toppers-alumni/*`)**: All 10 portraits wired (`SwapnonilNath.jpg`, `SrijaUpadhyay.jpg`, `AnkitBhattacharjee.jpg`, `IndrasabarnaHari.jpg`, `SaptaswaSengupta.jpg`, `Isha.jpg`, `Soudeep.jpg`, `Soham.jpg`, `Suchismita.jpg`, `Soumyajit.jpg`)
- **Faculty & Staff (`public/images/faculty/*`)**: All 50 faculty/staff portraits wired in `SEED_FACULTY` (`src/lib/data/school-seed.ts`), plus `FACULTY_HEADMASTER.jpg`. *(Note: `public/images/faculty/hm.png` also exists in the folder if an alternate Headmaster cutout is ever needed.)*

### Remaining Placeholder Slots (`src: null`) Ready for Photos
To fill any remaining blue placeholder slot, drop the photo into `public/images/` and set its `src` in `src/lib/media/placeholders.ts`:
- **Events (`1200x750`)**: `EVENT_EDUCATION_EMINENCE_2023`, `EVENT_RADHAKRISHNAN_AKASHVANI`, `EVENT_SCIENCE_CULTURAL_EXPO`, `EVENT_ANNUAL_SPORTS_MEET`
- **Infrastructure (`1200x900`)**: `INFRA_SCIENCE_LABS`, `INFRA_LIBRARY`, `INFRA_COMPUTER_LAB`
- **Gallery (`1200x900`)**: `GALLERY_MORNING_ASSEMBLY`, `GALLERY_RABINDRA_JAYANTI`, `GALLERY_NCC_SCOUTS`, `GALLERY_BOOK_FAIR_SEMINAR`, `GALLERY_ALUMNI_REUNION`

> **WSL Tip:** When copying files from Windows into `public/images/` under WSL, always strip `:Zone.Identifier` sidecar files before committing:
> `find public -name '*:Zone.Identifier' -delete`
