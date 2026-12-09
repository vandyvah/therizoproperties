# Phase 1 report: design system and public site

Branch `claude/therizo-platform-rebuild-03a84b`, 9 December 2026. Nothing is deployed, and DNS, hosting and the live site are untouched.

## 1. What was built

- **A new Next.js 16 app** replacing the Vite app on this branch, with strict TypeScript, Tailwind v4 design tokens and ESLint flat config. `npm run check` runs lint, typecheck, tests and the production build, and all four pass (84 pages generated).
- **Design system**:
  - Instrument Serif for display type and Manrope for text.
  - Paper/ink palette, with one trust colour (verified green) and brass reserved for Therizo Owned. All text colours meet WCAG AA.
  - Buttons, badges (Verified, Therizo Owned, Sample), form controls, layout primitives and the listing card.
  - Reviewable at `/design`, which is not indexed.
- **Public pages, all mobile-first:**
  - **Home:** hero search for Buy/Rent/Land, the six verification checks, featured Abuja listings, Therizo Owned, the Abuja area grid, Sell to Therizo and diaspora sections.
  - **Search** at `/properties`: plain GET filters that work without JavaScript, a mobile filter drawer, grid or map view, sort and pagination. Filtered URLs are noindexed and canonicalise to the clean URL.
  - **City and area pages:**
    - Area pages show live stats (count, sale range, medians), a FAQ, a map and nearby areas.
    - Areas with fewer than two live listings are noindexed.
    - Lagos and Port Harcourt are marked as opening soon.
  - **Listing pages** at `/properties/{city}/{area}/{slug}-{id}`:
    - Gallery with lightbox, facts, the verification report and an approximate-location map.
    - Enquiry and inspection forms, a report-listing dialog and similar listings.
    - A sticky WhatsApp/Enquire/Call bar on mobile.
  - **Verification and seller pages:** How We Verify, List Your Property (sample plan prices), Sell to Therizo (form) and Therizo Owned.
  - **Content:** nine guides written as questions, each opening with a 40–60 word answer plus steps and FAQs. Also a diaspora hub with six country pages, and Areas.
  - **Info pages:** About (team), Press, Contact (form and map), FAQ, Report Fraud (form), Materials Supply (form, kept at its old URL and left out of the nav), and the ROI calculator at `/tools/roi-calculator`.
  - **Legal and placeholders:** Privacy (NDPA 2023 draft) and Terms (fees-only model; purchases happen offline between buyer and seller). Unsubscribe, Saved and Command Center are placeholders. There is also a 404 page.
- **Currency display:** prices are always shown in NGN, with an indicative USD, GBP or CAD figure when the visitor picks one. The rates are marked as sample.
- **Sample data:** 20 sample listings across 15 areas. Every one is flagged `isSample` and shows a "Sample" tag, and a site-wide banner says the site is a preview.
- **Forms:** all six public forms validate on the server (zod), have a honeypot and keep what was typed when validation fails. In Phase 1 they **do not send or store anything**, and each says so on submit.
- **SEO, AEO and GEO groundwork:**
  - Per-page metadata and canonicals.
  - JSON-LD for Organization/RealEstateAgent, WebSite with SearchAction, BreadcrumbList, RealEstateListing with Offer, Place, FAQPage, Article and HowTo.
  - A sitemap index with pages, listings (including image entries), areas and guides.
  - `robots.txt` that allows search and AI crawlers through a single switch.
  - `/llms.txt`.
  - The Google verification meta tag and files are kept.

## 2. Files

- **New:**
  - Everything under `src/` (app routes, components, `lib`, `data`, `content`).
  - Config: `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`.
  - `scripts/copy-maplibre-worker.mjs`.
  - Docs: `docs/rebuild-plan.md` and this report.
  - A new developer `README.md`.
- **Modified:** `package.json`, `tsconfig.json`, `vercel.json` and `.gitignore`. The `.gitignore` used to exclude `.env.example`; it now excludes `.next/` and `public/vendor/`.
- **Moved:** the old README (site copy, company structure, remuneration) to `docs/company-and-legacy-copy.md`. Nothing in it was deleted.
- **Removed:** the old Vite app (`src/`, `index.html`, Vite/Vitest/Tailwind v3 configs, the old `scripts/`, and the static `sitemap.xml`, `robots.txt` and `llms.txt`, which are now generated). `supabase/` and the `public/` assets are untouched.

## 3. Tables, migrations, env vars, setup

- **Tables and migrations:** none in Phase 1. The schema, RLS policies and RLS tests come in Phase 2, together with accounts and payments. Until then the data layer (`src/lib/listings.ts`) reads the sample data, and its go-live rule (`isLive`: verified, plan current, review not overdue) is covered by tests.
- **Env vars** (see `.env.example`):
  - `NEXT_PUBLIC_SITE_URL`
  - `NEXT_PUBLIC_MAP_STYLE_URL` (defaults to OpenFreeMap, no key)
  - Supabase URL, anon key and service-role key, which are documented now and used from Phase 2.
- **Map tiles:** the plan listed a MapTiler key. I used OpenFreeMap instead because it needs no key or account; MapTiler can be swapped in later through `NEXT_PUBLIC_MAP_STYLE_URL`.
- **Setup:** `npm ci`, then `npm run dev`. The MapLibre worker is copied into `public/vendor/` automatically before `dev` and `build`.

## 4. Redirect map (all 301, one hop, tested)

| Old | New |
|---|---|
| `/our-standard` | `/how-we-verify` |
| `/team` | `/about#team` |
| `/locations/{abuja,lagos,port-harcourt}` | `/properties/{city}` |
| `/invest` | `/areas` |
| `/invest/{area}/{strategy}` (9 known areas) | `/properties/{city}/{area}` |
| `/invest/{other}/{strategy}` | `/areas` |
| `/submit-property` | `/list-your-property` |
| `/abuja-starter-kit` | `/guides/abuja-diaspora-starter-kit` |
| `/calculator`, `/calculator/advanced` | `/tools/roi-calculator` |
| `/blog`, `/blog/cluster/*`, `/blog/*` | `/guides` (the old blog had no published posts) |
| `/saved` | `/account/favourites` |
| `/dashboard/*`, `/admin`, `/owner-brief`, `/vault` | `/command-center` |
| `/properties/{old-id}` | `/properties` (308, from the page) |
| `/style-guide`, `/seo-health`, `/status` | **410 Gone** |

Unchanged URLs: `/`, `/properties`, `/contact`, `/press`, `/materials-supply`, `/guides/title-verification`, `/guides/buyer-guide`, `/guides/roi-methodology` and `/diaspora/*`. A test checks that every one of the 18 URLs in the old sitemap resolves to a live page.

## 5. Sonar sources

None are implemented in Phase 1. The source list and how each will be assessed are in `docs/rebuild-plan.md` §9, and each will be reported as built or skipped in Phase 4.

## 6. Risks and manual checks before cutover

- **Lighthouse** (mobile, simulated slow 4G, local `next start`):

  | Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
  |---|---|---|---|---|---|---|
  | Home | 88 | 100 | 100 | 100 | 3.7 s | 0 |
  | Search | 90 | 100 | 100 | 100 | 3.4 s | 0 |
  | Listing | 89 | 100 | 100 | 100 | 3.6 s | 0 |
  | Area | 85 | 100 | 100 | 100 | 3.6 s | 0 |

  Performance is just under the 90 target on three pages. What's left is bandwidth on the simulated link: about 200 KB of framework JavaScript, fonts and the hero image all download at once. Fixes already in: inline CSS, a lazy-loaded map, image quality 60 and a prioritised first image. Phase 5 measures on a Vercel preview (CDN, brotli) and works on fonts (e.g. dropping the italic face), the 41 KB favicon and lazy loading of images below the fold.
- **Content to review:** the privacy policy and terms are drafts for a lawyer. Tax notes on the diaspora pages are general and say "take advice". The guide content should get a once-over from your verification lead.
- **Sample content:** all listings, listers, plan prices and exchange rates are samples. Photos are hotlinked Unsplash images with credits and must be replaced with your own before launch.
- **OG images:** the old images in `public/og/` have garbled AI text and should be replaced in Phase 5.
- **X/Twitter handle:** the old site used both `@TherizoNG` and `x.com/TherizoProperty`. I used `@TherizoProperty`. Please confirm which is right.
- **Contact map:** the embed now searches by street address. At cutover it should use your Google Business Profile embed.
- **`.env` in git:** a `.env` file is tracked in git from the old repo. It holds only the old app's public Supabase URL and publishable key, which are client-safe and not used by the new app. Untracking it is your call.
- **Map pins:** pins stack at country zoom on `/properties?view=map`. Clustering arrives with real data.
- **Cutover itself** needs your approval: Vercel project settings, env vars, migrations and the sitemap submission.
