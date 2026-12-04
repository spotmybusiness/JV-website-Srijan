# Jadavpur Vidyapith — Visual Design System, Layout & Seed Content

## 1. Locked Color Palette (Blue & White Institutional Theme)
Define these as CSS custom properties in `src/app/globals.css` and Tailwind theme tokens:
- `--jv-clouds: #FFF8E7;`       /* Warm cream canvas accents, highlight cards, subtle tinted panels */
- `--jv-clear-skies: #8CC1E9;`  /* Soft sky blue badges, primary hero highlight button, subtle accents */
- `--jv-deep-ocean: #12284B;`   /* Primary institutional navy: hero overlays, dark headers, footer, portal chrome */
- `--jv-blueberry: #0055A0;`    /* Primary royal blue: primary CTAs, active nav pills, official portal links */
- `--jv-bluebird: #438BC4;`     /* Secondary medium blue: hover states, borders, secondary visual accents */
- `--jv-white: #FFFFFF;`        /* Crisp page surface and card backgrounds */
- Ensure WCAG 2.1 AA contrast ratios (>= 4.5:1 for body text) on every combination.

## 2. Typography
- **Editorial Display Serif (Hero & Tour Section Headings):** `Playfair Display` (weight 500–700).
- **Clean UI & Portal Sans-Serif:** `Plus Jakarta Sans` (weight 400–700).
- **Native Bengali Script:** `Noto Sans Bengali` (weight 400–700) — never use generic fallback fonts for Bengali titles/notices.

## 3. Hero Section Specification (Reference-Matched Layout)
Modeled directly on an editorial university/school hero:
- **Full-Viewport Canvas (`min-h-[92vh]`):** Edge-to-edge full-bleed campus photograph placeholder with a refined `Deep Ocean (#12284B)` vertical gradient overlay so white typography pops cleanly.
- **Floating Header Overlay:**
  - **Left:** School Crest placeholder + stacked `JADAVPUR VIDYAPITH` / `ESTD. 1957 • KOLKATA`.
  - **Center:** Translucent frosted-glass pill navbar (`bg-[#12284B]/55 backdrop-blur-md border border-white/15 rounded-full px-2 py-1.5`) with small icons + crisp uppercase links: `TOUR`, `ACADEMICS`, `ADMISSIONS`, `CAMPUS LIFE`, `PORTAL`.
  - **Right:** `EN | বাংলা` toggle + prominent **`LOGIN ▾`** dropdown button offering 4 clear options:
    1. **Admin Login** (`/admin/login?role=admin`)
    2. **Headmaster Login** (`/admin/login?role=headmaster`)
    3. **Teacher Login** (`/teacher/login`)
    4. **Student Login** (`/student/login`)
  - On scroll past hero, header transitions smoothly to a sticky crisp white/Deep Ocean bar with subtle border.
- **Center Focal Stack:**
  - Two delicate tracked uppercase eyebrow lines above headline (`ESTD. 1957 • JADAVPUR, KOLKATA` and `GOVT.-SPONSORED CO-ED HIGHER SECONDARY • BENGALI & ENGLISH MEDIUM`).
  - Large centered serif headline in pure white: **`LEGACY OF EXCELLENCE.`** (or bilingual equivalent when Bengali is active).
  - Concise two-line subheadline underneath.
  - Two side-by-side CTAs at bottom-center:
    - Primary button (high-contrast pop matching reference): `bg-[#FFF8E7] text-[#12284B] hover:bg-[#8CC1E9]` → **`Take a Tour ↗`** (scrolls smoothly to `#tour` / Tour chapters).
    - Secondary button (clean glass/outline): **`Official Portal ↗`** (navigates to `/portal`).
  - Subtle vertical rotated label along left edge (`JADAVPUR VIDYAPITH / ESTD. 1957`) and delicate `+` architectural markers on desktop.

## 4. Controllable 'Events' Side-Scrolling Strip (Directly Below Hero)
- Sits flush underneath the hero section as a sleek `Deep Ocean (#12284B)` / `Clouds (#FFF8E7)` editorial band.
- **Left Sticky Header:** Bold `EVENTS` label + **Play/Pause** toggle + **Previous / Next** arrow buttons + `All Events →` link.
- **Horizontally Scrolling Card Track:** Smooth CSS/JS controllable marquee/carousel of summarized current/upcoming/featured event cards (each showing a labeled thumbnail photo placeholder, date pill, category tag, concise bilingual title, and 1-line summary).
- **Interaction:** Auto-rotates gently, pauses immediately on mouse hover, touch, keyboard focus, or when user clicks Pause; arrow buttons scroll card-by-card smoothly. Clicking ANY card navigates to its dedicated detail page at `/events/[slug]`.

## 5. Manual Photo Placeholder System (Critical Requirement)
The site must look visually rich right away while making manual photo replacement effortless:
- Create a single reusable `<SchoolImagePlaceholder />` component (`src/components/shared/SchoolImagePlaceholder.tsx`) AND a central registry file `src/lib/media/placeholders.ts`.
- Each placeholder entry defines: `id`, `slotLabel` (e.g., `"HERO_MAIN_CAMPUS"`), `recommendedAspect` (e.g., `"16:9"`), `recommendedSize` (e.g., `"1920x1080"`), `caption`, and `src: string | null` (set to `null` initially; when the developer drops a real file into `/public/images/...` and sets `src`, the component automatically renders `next/image` instead of the placeholder!).
- Style empty placeholders tastefully using subtle `Deep Ocean` / `Blueberry` / `Clear Skies` architectural gradients, fine grid lines, a subtle camera/image icon, and a clean bottom-left badge showing the slot ID and recommended dimensions (so it looks intentional during a demo, never broken).
- Include generous photo placeholder slots across the Homepage Tour:
  - 1 full-bleed Hero campus slot
  - 5+ Event card thumbnail slots
  - 4–5 Infrastructure bento grid slots (Main Building, Science Labs, Library, Computer Lab, Playground)
  - 3+ Board Toppers portrait slots
  - 4+ Faculty / Headmaster portrait slots
  - 4–6 Campus Life & Gallery mosaic slots

## 6. Two-Portion Tone Separation
- **Portion 1 (`Take a Tour` — Homepage & Campus Pages):** Warm, editorial, photo-forward, serif headings (`Playfair Display`), generous whitespace, `Clouds (#FFF8E7)` and `Clear Skies (#8CC1E9)` accents over white surfaces.
- **Portion 2 (`Official Portal` — `/portal`, `/notices`, `/tenders`, `/admin/*`):** Ultra-professional, structured, authoritative institutional utility. Crisp white surfaces, `Deep Ocean (#12284B)` header bar, `Blueberry (#0055A0)` focus states, high-clarity tables/cards, status badges, and zero decorative clutter.

## 7. Verified Seed Data (Sourced from `jadavpurvidyapith.in` — Marked for School Verification)
Use this real school data in `src/lib/data/school-seed.ts` (avoid generic lorem ipsum):
- **School Identity:** Jadavpur Vidyapith, Estd. 1957, Kolkata. One of the best Govt.-sponsored Co-Ed Higher Secondary Day Schools offering both Bengali & English Medium (Classes V to XII; Science, Arts, Commerce in HS).
- **YouTube Channel:** `https://www.youtube.com/channel/UC1LjjWld52EM-vVC3akHorg/videos`
- **Sample Bilingual Notices:**
  1. `Urgent Submission of BSP Portal-Generated Transfer Certificate (TC) for Class XI Registration` (Category: `urgent`, Pinned: true)
  2. `নেশা মুক্ত ভারত (Nasha Mukt Bharat) অভিযানে অংশগ্রহণ সংক্রান্ত বিজ্ঞপ্তি` / `Participation Notice: Nasha Mukt Bharat Abhiyan` (Category: `general`)
  3. `Higher Secondary (Class XI) Admission Guidelines & Document Verification Schedule` (Category: `admission`)
- **Sample Board Toppers:**
  1. **Srija Upadhyay** — Class XII (HS), Year 2023, **7th in West Bengal**. Quote: *"JV is not only a school but has played the role of a great support throughout my journey."*
  2. **Soudeep Bhadra** — Class X (Madhyamik 2017, **17th in West Bengal**) & Class XII (HS 2019, **16th in West Bengal**). Quote: *"The days were eventful and full of enjoyment that inspired me in my study and gathering personality."*
  3. **Suchismita Karmakar** — Class X (Madhyamik 2018, **17th in West Bengal**, **95.7%**, 1st in School) & HS 2020 batch.
- **Sample Events & Media Highlights (for the Controllable Events Strip & `/events/[slug]`):**
  1. `education-eminence-2023` — **Education Eminence 2023 — Best Public School for Academic Excellence** (News 18 বাংলা, 30 May 2023)
  2. `education-eminence-2022` — **Education Eminence 2022 Feature** (News 18 বাংলা, 20 May 2022)
  3. `dr-radhakrishnan-smaran-akashvani` — **ড: সর্বপল্লি রাধাকৃষ্ণন স্মরণ (Akashvani Kolkata Gitanjali)** (5 September 2022)
  4. `annual-science-cultural-exhibition` — **Annual Science & Cultural Exhibition** *(Placeholder event — marked `[Verify Date]`)*
  5. `annual-sports-meet` — **Annual Inter-House Athletic & Sports Meet** *(Placeholder event — marked `[Verify Date]`)*