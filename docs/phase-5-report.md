# Phase 5 report: SEO, answer engines and the price report

10 December 2026. Branch `claude/therizo-platform-rebuild-03a84b`. Nothing deployed; DNS and hosting unchanged.

Checks: lint clean, typecheck clean, **177 tests pass** (37 new: 6 database-rule tests and 31 unit tests), production build passes, the new SEO audit finds **no errors on all 62 sitemap pages**.

## 1. What was built

**Public pages now read live listings.** Phase 2 promised this and had not done it. With a database connected, every public page (home, search, city, area, listing, Therizo Owned, sitemaps, llms.txt) reads a new database view, `public_listings`, which only returns listings that are live, verified, paid and not expired. The view never exposes the street address, the lister's account, email or phone; a private owner is shown as "Private owner". Results are cached for 5 minutes and refreshed at once when staff verify a listing, a payment lands, a lister edits or pauses a listing, photos change, or the daily job expires listings. Without a database (local preview) the sample listings still show, and the "sample data" banner appears only then.

**Abuja property price report** at `/reports/abuja-property-price-report`:
- A one-sentence answer at the top (for readers and answer engines): the median asking price of a verified home for sale and the median yearly rent, with the number of homes behind each figure.
- Key figures, prices by area, prices by bedrooms, land per m².
- **A figure is published only when at least 3 listings stand behind it.** Smaller areas are counted in the city totals and named, but not given their own figures.
- Figures are medians with the middle-half range, rounded to three significant figures.
- The method is published on the page: which listings count, what is measured, the limits ("asking prices, not sale prices; not a valuation"), the method version.
- Questions with direct answers, a "cite this report" line for journalists, links to the area pages, and from every area page back to the report.
- Structured data: `Dataset` and `FAQPage`.
- **Monthly archive:** on the first run of each month the daily job freezes that month's figures as an edition at `/reports/abuja-property-price-report/2026-12` etc. The database refuses any change to a frozen edition.
- **While the figures come from sample listings the page says so in a box, is marked noindex and is left out of the sitemap.** It enters the sitemap by itself once real listings give publishable figures.
- `/reports` lists the reports; the footer links to it.

**IndexNow.** When a listing goes live or leaves, its URL, its area, its city and /properties are sent to IndexNow (Bing, Yandex and others; Google does not use IndexNow). Sent only from the production deployment and only when `INDEXNOW_KEY` is set; the key is served at `/indexnow-key.txt`.

**Structured-data rules test** (`src/lib/schema-rules.test.ts`): every JSON-LD block the site emits (Organization, WebSite, Article, FAQPage, HowTo, Place, RealEstateListing, BreadcrumbList, Dataset) is built from the real content and checked: valid JSON, schema.org context and type, absolute https URLs, no empty or missing values, the properties Google requires per type, coordinates inside Nigeria, positions numbered from 1. New guides, areas and listings are checked automatically.

**SEO audit script** (`scripts/seo-audit.mjs`): reads the sitemap of any running build (local or a Vercel preview) and checks every page: status 200, `lang`, one `<h1>`, title and description length, canonical pointing at itself, no noindex on a sitemap page, Open Graph image, alt text on every image, JSON-LD parses. Also robots.txt and llms.txt. Exit code 1 on any error, so it can gate a deployment.

**Fixes found along the way:**
- Share images, listing structured data and the image sitemap added Unsplash-only resize parameters to every photo, which would have produced broken URLs for real lister photos. A shared `sizedPhoto` helper now resizes Unsplash samples via Unsplash and lister photos via Supabase (when its image transformations are switched on), and otherwise uses the uploaded file.
- A live listing whose photos were later removed would have crashed its page and its card. It now shows a placeholder.
- Listing structured data named private owners as the seller ("Private owner"). It now names only companies and Therizo.
- Meta descriptions over 158 characters (most listing and area pages) are now shortened at a word with "…" instead of being cut by Google mid-word.
- Lister photos are shrunk to 1600 px in the browser before upload (they already were on the Sell to Therizo form).
- The deprecated `priority` image prop is replaced by `loading="eager"` + `fetchPriority="high"` on the first visible photo, and `preload` on the home hero.

**Guides in Q&A format, llms.txt, robots and sitemaps** were built in Phase 1 and already met the plan (40–60-word direct answers, FAQs, HowTo steps, authors and dates, AI crawlers allowed). This phase added the report to the sitemap index (a fifth sitemap, `reports.xml`), to llms.txt and to the footer.

**Lighthouse, mobile** (local production build, simulated slow 4G):

| Page | Performance | Accessibility | Best practices | SEO | LCP |
|---|---|---|---|---|---|
| Home | 90 | 100 | 100 | 100 | 3.3 s |
| Search | 92 | 100 | 100 | 100 | 3.4 s |
| Listing | 87 | 100 | 100 | 100 | 3.9 s |
| Area | 99 | 100 | 100 | 100 | 0.9 s |
| Price report | 95 | 100 | 100 | 66* | 0.9 s |

\* Lighthouse lowers SEO for the noindex tag, which is deliberate while the figures are sample. With real data it is indexable.

The listing page is the only one below 90. Its largest image is a sample photo downloaded from Unsplash, so the time is set by a third-party host under simulated slow 4G. It needs measuring again on a Vercel preview with real Supabase photos (cutover checklist, step A).

**Cutover checklist:** `docs/cutover-checklist.md`, covering before the day, the day itself, straight after, two weeks of watching, and rolling back.

## 2. Files

New:
- `supabase/migrations/20261212120000_platform_public_site.sql`: `public_listings` view, `price_reports` table (frozen editions).
- `src/lib/listings-db.ts` (+ test): reads public listings, photos and verification checks; cached with a tag.
- `src/lib/public-refresh.ts`: refreshes the cache and pings IndexNow.
- `src/lib/indexnow.ts`, `src/app/indexnow-key.txt/route.ts`.
- `src/lib/price-report.ts` (+ test), `src/lib/price-report-store.ts`.
- `src/app/reports/page.tsx`, `src/app/reports/[report]/page.tsx`, `src/app/reports/[report]/[edition]/page.tsx`.
- `src/components/reports/price-report-view.tsx`, `src/components/reports/method.tsx`.
- `src/lib/photo-url.ts`, `src/lib/shrink-image.ts`.
- `src/lib/schema-rules.test.ts`, `scripts/seo-audit.mjs`.
- `docs/cutover-checklist.md`, this report.

Changed:
- `src/lib/listings.ts`: `allLive` reads the database.
- `src/lib/seo.ts`: `datasetSchema`, `clipDescription`, private owners not named.
- `src/lib/sitemap.ts`: reports sitemap; sized photos.
- `src/app/llms.txt/route.ts`, `src/components/layout/footer.tsx`, `src/app/layout.tsx` (banner only for sample data).
- Area and listing pages, listing card, gallery, home hero (images).
- Refresh hooks in `command-center/actions.ts`, `account/actions.ts`, the Paystack webhook and the expire-listings job (which also publishes the monthly edition).
- `src/components/account/uploader.tsx`, `src/components/forms/photo-picker.tsx`, `src/lib/image-loader.ts`.
- `.env.example`, `supabase/tests/*`.

## 3. Tables, settings and setup

| Item | What it does |
|---|---|
| `public_listings` (view) | The public face of listings: only those that pass `listing_is_public`, without address or contact details. Readable by anyone. |
| `price_reports` (table) | One row per city per month. Anyone can read; only the server (service role) can add; nobody can change a row. |
| `INDEXNOW_KEY` | Any random string of 8–128 letters, digits or dashes. Not secret: it is published at `/indexnow-key.txt`. |
| `NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORMS` | "on" resizes lister photos through Supabase (a paid Supabase add-on). Leave empty otherwise. |

No new accounts are needed. Bing Webmaster Tools (free, signed in with the owner's Microsoft or Google account) is useful after cutover to see IndexNow and submit the sitemap.

## 4. Redirects

No changes. The Phase 1 redirect map still covers all 18 URLs of the old sitemap in one hop (tested). Before cutover, the full Search Console export should be checked against it (checklist A).

## 5. Answer engines (AEO/GEO)

What answer engines and AI assistants get from the site:
- Direct answers first: every guide, diaspora page and the price report open with a short answer in plain sentences.
- Numbers with their source, date and sample size, in a form that can be quoted ("as of 10 December 2026 … (10 homes) … based on Therizo's own verified listings").
- A published method and a citation line, which make the figures safe to cite.
- `llms.txt` lists the key pages, now including the price report.
- robots.txt allows the main AI crawlers on public pages and blocks private areas.
- Structured data on every public page type, now tested.

## 6. Risks and manual checks

- **The report needs real listings.** Until verified, paid listings exist, the report shows "not enough listings" or sample figures and stays out of search. It must not be promoted before then.
- **Asking prices, not sale prices.** The page says so in four places; press use should keep that wording.
- **Small areas.** With few listings, one expensive home can move an area's median. The 3-listing minimum limits this; raising it to 5 later is a one-line change (`MIN_LISTINGS`), and the method version should then go to v2.
- **Listing page LCP** to be re-measured on a Vercel preview with real photos.
- **Supabase image transformations** are off by default. Real photos are served at up to 1600 px, already compressed; switching transformations on makes them smaller on phones but costs money.
- **Cache delay.** A listing change made outside the app's own actions (for example directly in the Supabase dashboard) shows on the public site within 5 minutes, not at once.
- **Manual checks for the owner:** read the report page and its method wording; confirm the "cite this report" wording suits press use.
- **Termii:** the sender ID "Therizo" was submitted for approval on 10 December 2026 (Termii quotes 5 business days). Six KYC documents show "Pending" on Termii.
- **Uncommitted files in `docs/`:** the re-exported Termii letter PDFs (airtel, glo, mtn), checked to contain RC 9201328 and the CEO's name; and two company documents (`Business Registration doc.jpeg`, `Certificate pof Incorporation.jpeg`), which are not committed unless the owner says so.
