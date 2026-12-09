# Therizo rebuild: Step 0 findings and plan

Status: **draft for owner approval. No code has been written.**
Branch: `claude/therizo-platform-rebuild-03a84b`. The live site, DNS and hosting stay untouched until you approve the cutover.

---

## 1. What exists today (inspected 2026-12-09)

| Item | Finding |
|---|---|
| Stack | Vite + React 18 SPA (built in Lovable), React Router, Tailwind + shadcn/ui, TanStack Query. 183 source files, 664 commits. |
| Rendering | Client-side only. Every URL returns the same 6.6 KB `index.html`; titles, meta and content are injected by JavaScript. Crawlers that don't run JS (most AI crawlers, social previews) see only the homepage meta and a `<noscript>` block. **This is the main SEO weakness and the reason to change stack.** |
| Hosting | Vercel (`vercel.json`: SPA rewrite, HSTS, security headers). |
| DNS | Cloudflare nameservers (`rex` / `annalise`), A records pointing at Vercel (DNS-only). |
| Backend | Supabase project `yiisimmsiuradpniekxs` (self-owned, same one the live site uses). 36 migrations, RLS on, buckets incl. `property-media`. |
| Tables | properties, property_media, property_documents, due_diligence_checks, property_submissions, leads, clients, deals, deal_consultant_shares, viewings, roi_calculations, blog_posts, blog_clusters, blog_internal_links, blog_post_images, buyer_shortlists, saved_searches, nurture_sends, testimonials, fraud_reports, contact_submissions, material_requests (+items), analytics_events, activity_log, activity_signals, admin_notifications, announcements, audit_log, profiles, user_roles (`admin`/`spc`/`support`). |
| Data | Public reads return **no listed properties and no published blog posts**. Nothing dynamic is indexed, so there is no per-listing SEO value to carry over. |
| Edge functions | analytics-alert, analytics-digest, bing-submit, indexnow, nurture-dispatch, nurture-unsubscribe, owner-admin-api, owner-auth (password gate), roi-lead-email, saved-search-alerts/-unsubscribe, shortlist-email/-sync, sitemap. Email via Resend from the verified root domain. |
| Scheduler | pg_cron + pg_net via Vault (`therizo-*` jobs, created inactive). **This becomes the single scheduler.** |
| Analytics | First-party (`analytics_events` table + PageViewTracker), cookie consent banner. No GA tag found. |
| Search verification | `google-site-verification` meta `YVy_0GLII…`, files `google2e061b228abc1074.html`, `google92982f5a15c6c4fe.html`, a long-named `.txt` verification file, `pinterest/`. Bing meta is a placeholder. All kept. |
| SEO files | Static `sitemap.xml` (18 URLs), `robots.txt` (AI crawlers allowed), `llms.txt`, Organization + WebSite JSON-LD in `index.html`, OG image `og/og-home.jpg`. |
| NAP | Therizo Property and Development Corporation · Suite C1, Plot 759, Kubwa Extension, F15, Abuja FCT · +234 803 483 0087 · hello@therizoproperties.com · WhatsApp wa.me/2348034830087. sameAs: X, Facebook, LinkedIn, YouTube. Also used in places: info@, press@, abuja@, lagos@, portharcourt@. |
| Local tooling | Node 24, Docker, Supabase CLI 2.105, Vercel CLI, gh — enough to run Supabase locally for RLS tests. |

---

## 2. Stack decision

The existing stack is **not suitable** for the SEO/AEO/GEO goals (client-only rendering), so the rebuild uses the default from the brief, reusing what is good:

- **Next.js (App Router, TypeScript)** replaces Vite in the same repo, on this branch. Public pages are static or ISR (revalidated on listing changes); dashboards are dynamic.
- **Tailwind + shadcn/Radix** kept (already in the repo), restyled through a new design system. Fonts self-hosted via `next/font`.
- **Supabase**: same Postgres/Auth/Storage. New schema is added by new migrations; old tables are left in place (read-only, not dropped) until after cutover. Development and all tests run on **local Supabase (Docker)**; production gets the migrations only at cutover.
- **Payments**: Paystack behind a `PaymentProvider` interface (`initialize`, `verify`, `parseWebhook`, `createSubscription`), so Flutterwave is a second adapter later.
- **Scheduler (one only)**: Supabase **pg_cron** (already set up) calls signed Next.js job routes (`/api/jobs/*`, shared-secret header). Vercel cron is not used. Long jobs (sonar) fan out one call per source so each stays short.
- **LLM**: one server module `lib/llm` (OpenAI **GPT-6 Luna**, `gpt-6-luna`; model and key set by env vars, key server-only), every call logged to `llm_calls` (tokens, cost, purpose) with a daily spend cap in `settings`. **Split decided by the owner 2026-12-09 (same as Vandyvah): Claude does the research in chat, Luna only writes.** Claude researches leads (owners, distressed and stalled properties, suppliers) from official APIs, RSS feeds and public pages, keeps the source URL and the time it was found, and loads them into the Command Center through a loader (`sonar_runs` row "research in chat", cost 0). Luna writes: outreach drafts to owners and suppliers from that evidence (≈$0.0003 each), short plain-language summaries of a lead, and replies to classify. Scoring is rules in code (no AI). Never used for verification. **Sending is automatic, like Vandyvah (owner 2026-12-09: "forget about the rule, do it like Vandyvah")**, with an on/off switch per channel and campaign in Settings, a daily send cap, quiet hours (Lagos time), the permanent suppression list and an unsubscribe/STOP line in every message.
- **Email**: Resend (already verified on the root domain), templates stored in the DB and editable in the Command Center.
- **SMS**: Termii (Nigerian, sender-ID support) behind a `Messaging` interface. **WhatsApp**: Meta WhatsApp Cloud API, approved templates only.
- **Bot protection**: Cloudflare Turnstile on public forms (DNS is already on Cloudflare). **Rate limiting**: Postgres-backed limiter (no new vendor).
- **Maps**: MapLibre GL + OpenStreetMap-based tiles (MapTiler key) for listing/area maps, loaded only when scrolled into view; Google Maps embed only on Contact (to match the Business Profile).
- **Images**: Supabase Storage + `next/image` with a Supabase loader (resized, WebP/AVIF, lazy).
- **Tests**: Vitest (unit + route handlers), pgTAP or Vitest-against-local-DB for RLS, Playwright for page smoke tests + screenshots, Lighthouse CI on home/listings/property/area.

---

## 3. Page map and URLs

Top nav (5): **Properties · How We Verify · Sell to Therizo · List Your Property · Guides**. Utility bar: currency (NGN/USD/GBP/CAD), Sign in, WhatsApp. About, Contact, FAQ, Area Guides, Therizo Owned, Diaspora in the footer and in page links.

| Page | URL |
|---|---|
| Home | `/` |
| All listings (grid + map, filters, sort, pagination) | `/properties` (filters as query params, canonical without them) |
| City page | `/properties/abuja`, `/properties/lagos`, `/properties/port-harcourt` |
| Area page (programmatic: overview, price ranges from our data, amenities, title notes, live listings; `noindex` below N listings) | `/properties/abuja/gwarinpa` |
| Property | `/properties/abuja/maitama/4-bed-duplex-<shortid>` |
| Therizo Owned | `/therizo-owned` |
| How Verification Works | `/how-we-verify` |
| List Your Property (plans) | `/list-your-property` |
| Sell to Therizo | `/sell-to-therizo` |
| Area Guides index | `/areas` |
| Buyer Guides | `/guides`, `/guides/<slug>` (existing slugs kept) |
| Price report | `/reports/abuja-property-price-report` (+ dated archive) |
| Diaspora hub | `/diaspora`, `/diaspora/<country>` (kept) |
| About (+ team, press) | `/about`, `/press` (kept) |
| Contact, FAQ, Privacy, Terms, Report fraud, Unsubscribe | `/contact`, `/faq`, `/privacy`, `/terms`, `/report-fraud`, `/unsubscribe` |
| Lister area | `/account` (dashboard, listings, documents, invoices, favourites) |
| Consent link | `/consent/<token>` |
| Command Center | `/command-center/*` (noindex, role-gated) |
| ROI calculator (kept as a buyer tool, if you agree) | `/tools/roi-calculator` |
| Machine-readable | `/sitemap.xml` (index → listings, areas, guides, static), `/robots.txt`, `/llms.txt` |

---

## 4. Old → new redirect map (301)

| Old | New |
|---|---|
| `/` · `/properties` · `/contact` · `/press` · `/privacy` · `/terms` · `/report-fraud` · `/unsubscribe` · `/guides/title-verification` · `/guides/buyer-guide` · `/diaspora` · `/diaspora/:country` | unchanged |
| `/properties/:idOrSlug` | `/properties/<city>/<area>/<slug>-<id>` if found, else `/properties` |
| `/our-standard` | `/how-we-verify` |
| `/team` | `/about#team` |
| `/locations/abuja` · `/locations/lagos` · `/locations/port-harcourt` | `/properties/abuja` · `/properties/lagos` · `/properties/port-harcourt` |
| `/invest` | `/areas` |
| `/invest/:area/:strategy` (ikoyi, lekki, victoria-island, ajah / maitama, asokoro, katampe …) | `/properties/<city>/<area>` |
| `/submit-property` | `/list-your-property` |
| `/abuja-starter-kit` | `/guides/abuja-diaspora-starter-kit` |
| `/calculator` · `/calculator/advanced` · `/guides/roi-methodology` | `/tools/roi-calculator` (· `?mode=advanced`) · `/guides/roi-methodology` kept |
| `/blog` · `/blog/:slug` · `/blog/cluster/:slug` | `/guides` · `/guides/:slug` · `/guides` |
| `/saved` | `/account/favourites` |
| `/materials-supply` | **your call** (see §11) |
| `/dashboard/*` · `/admin` · `/owner-brief` · `/vault` | `/command-center` (noindex) |
| `/style-guide` · `/seo-health` · `/status` | removed (410) |

Before cutover: export Google Search Console → Pages (indexed URLs) and check every one against this map.

---

## 5. Data model (new tables, all with RLS)

**People and roles**
- `profiles` (extended): account_type `agent|developer|owner`, phone, phone_verified_at, email_verified_at, company, `agent_reg_body` + `agent_reg_number` (e.g. LASRERA), city.
- `staff_roles`: `super_admin|staff` (replaces the password-gated owner admin).

**Catalogue**
- `cities`, `areas` (slug, centroid lat/lng, overview, amenities, title notes, min listings to index).
- `listings`: lister_id, source `lister|therizo_owned|sonar_consented`, type, purpose `sale|rent|land`, price_ngn, beds/baths/size, features, lat/lng, area_id, slug, short_id, status `draft|submitted|in_verification|approved|live|expired|rejected|withdrawn|sold`, `verified_at`, `paid_through`, `expires_at`, `featured_until`.
- `listing_media` (order, uploaded_by, origin must be `lister` or `staff`; no scraped media), `listing_documents` (private bucket path, doc type).
- `favourites`, `enquiries`, `inspection_requests`, `listing_reports`, `listing_views_daily`.

**Verification**
- `verifications` (one per listing per cycle): outcome `pending|approved|rejected|needs_info`, reason, reviewer, decided_at, re-verify due date.
- `verification_checks`: title type + reference, registry search (AGIS/state) result, survey plan check, identity match, physical inspection (date, inspector, photos), encumbrance/dispute check, notes; each row stamped with staff + time.
- `verification_events` (append-only log).
- Public summary is a view exposing only what was checked, by whom (role/initials), and date.

**Money**
- `plans` (kind `verification|listing_duration|featured_boost|subscription`, price, duration_days, included_listings, active), all admin-edited.
- `orders` → `payments` (provider, reference, status, raw event) → `entitlements` (listing_id, plan, starts/ends).
- `subscriptions`, `invoices`, `webhook_events` (provider event id unique → idempotency).

**Distressed program**
- `sell_submissions` (form + consent timestamp), `deals` (stage enum New → … → Sold), `deal_notes`, `deal_files`, `deal_activity`, `offer_calcs` (inputs + outputs + assumptions version).

**Sonar**
- `sonar_sources` (adapter key, kind local/international, enabled, schedule, weight overrides, robots/terms review date and note), `sonar_runs` (hits, found, leads, errors), `sonar_items` (raw find, source URL, fetched_at, content hash).
- `property_leads` (normalised, sub-scores with reasons, total score, stage, dedupe key, est. market value), `supplier_leads` (maker, category, distributor status `NO_DISTRIBUTOR|WEAK|HAS_DISTRIBUTOR`, evidence URLs, landed-cost calc), `duty_rates` (editable).
- `area_price_stats` (from our listings + logged market observations).
- `outreach_messages` (channel, draft, edited body, approved_by, sent_at, status), `contact_attempts`, `replies`, `suppression_list` (hashed email/phone, permanent), `consent_requests` (token, expires, completed_at, signed agreement file).

**Platform**
- `settings` (currency rates, re-verification months, sonar thresholds, AI-crawler policy, featured slots…), `email_templates`, `audit_log` (every admin action), `llm_calls`, `rate_limits`, `data_requests` (NDPA export/deletion).

---

## 6. Rules enforced in the database, not the UI

1. **Go-live**: anonymous/public `select` on `listings` is allowed only where `status='live' AND verified (latest verification approved, not past re-verify date) AND an active paid entitlement (or admin-granted sponsored entitlement) AND expires_at > now()`. A trigger blocks setting `status='live'` unless the same conditions hold. Expiry hides a listing instantly through the policy; the daily job then flips status and sends reminders (7 days and 1 day before).
2. **Paid**: only the webhook handler (service role) writes `payments.status='success'` and `entitlements`. Clients can't insert or update either.
3. **Consent before publish**: a listing with `source='sonar_consented'` cannot leave draft without a completed `consent_requests` row from that owner, and its media must have `origin='lister'`. It still goes through verification and payment/sponsorship like any other.
4. **Outreach** (changed by the owner 2026-12-09 to automatic sending, as in Vandyvah): a message can move to `sent` only by the sending job (service role) or a staff user, only while that channel's auto-send switch is on and under the daily cap, and a trigger rejects any recipient on the suppression list. One click in Settings stops all sending.
5. **Private documents**: `listing_documents` bucket private; signed URLs (5 min) generated server-side for the owner or staff only.
6. **Listers** see and edit only their own rows; staff see all; every staff write goes to `audit_log`.

---

## 7. Payment flow (Paystack)

1. Lister picks plan(s) → server creates `order` (amount from `plans`, never from the client) → `PaymentProvider.initialize` → redirect to Paystack checkout (cards, bank transfer, USSD; NGN, with USD for international cards if your Paystack account has it enabled).
2. Paystack → `POST /api/webhooks/paystack`: verify `x-paystack-signature` (HMAC-SHA512 with secret key), store in `webhook_events` (unique event id → replays ignored), re-verify the transaction by API, then mark paid and create entitlements in one transaction. Receipt email + invoice PDF.
3. The return page only shows "processing" until the webhook has landed.
4. Subscriptions: Paystack Plans; `subscription.create` / `invoice.payment_failed` / `subscription.disable` events update included-listing quota.

---

## 8. Command Center modules

- **Overview KPIs**: active/pending listings, verification queue age, revenue by plan (day/month), enquiries, distressed pipeline value by stage, sonar leads by stage.
- **Queues**: Verification · Listing approvals · Reported listings · Enquiries inbox · Sell-to-Therizo submissions · Sonar leads · Outreach awaiting approval.
- **Verification workspace**: checklist, inspection photo upload, document viewer (signed URLs), outcome buttons, history.
- **Deals**: kanban, deal page (notes, files, activity), offer calculator (editable assumptions, results labelled "estimate"), "Mark Listed" creates a Therizo Owned listing in verification.
- **Sonar**: sources (enable, weights, thresholds, last run, terms note), runs log, "Run now", lead list + detail (sub-scores and reasons, dedupe matches, source link and timestamp), Supplier Opportunities list, outreach composer (LLM draft → edit → approve → send), consent link generator.
- **Settings**: plans and prices, currency rates, re-verification period, email templates, AI-crawler policy, staff and roles.
- **Audit log** (filterable), **NDPA requests**.

---

## 9. Sonar sources (adapters, all disabled until their terms are reviewed)

Each adapter: `fetch()` (official API / RSS / public page only, robots.txt checked, rate-limited, cached) → `normalise()` → `score()` → `dedupe()`. Source URL + timestamp saved on every item.

| Source | Method | Initial assessment |
|---|---|---|
| AMCON asset disposal announcements | public pages / notices | Likely fine; check robots and terms. |
| Bank / mortgage lender disposal pages (named list you approve) | public pages | Per-bank review. |
| Newspaper public & auction notices (foreclosure, court, receivership) | RSS / public notice pages | Per-paper review; many have RSS. |
| Property portals / classifieds (distress keywords) | public pages | **Most portals' terms forbid automated collection.** Expect to skip these and offer a staff "paste a link" capture instead (manual entry, still scored and deduped). |
| Area price data | our own listings + staff-logged observations | No third-party scraping needed. |
| Diaspora demand signals | our site search + enquiry country data, Google Trends (official API if access is granted), public event listings | Aggregate only, no personal profiles. |
| Building-tech makers "where to buy" pages | public pages, staff-seeded maker list | Fine per site; evidence URLs stored. |

The final report will list each source as implemented or skipped, with the reason.

---

## 10. Build phases (each ends with lint, typecheck, tests, build, mobile + desktop screenshots)

1. **Design system + public site**: Next.js scaffold, tokens/components, all public pages on sample data (clearly marked), redirects, metadata, base schema. Design reviewed page by page.
2. **Listers + payments + verification**: auth (email + phone OTP), lister dashboard, uploads, plans, Paystack, webhooks, go-live RLS, expiry job, verification workspace, emails.
3. **Distressed program**: Sell to Therizo form, deals kanban, offer calculator, Listed → Therizo Owned.
4. **Command Center + sonar**: KPIs, queues, settings, audit; sonar framework, adapters, scoring, dedupe, outreach drafting + approval, suppression, consent flow; WhatsApp/SMS adapters.
5. **SEO/AEO/GEO hardening**: sitemaps, structured data validation, guides in Q&A format, price report + methodology, llms.txt, Lighthouse 90+ mobile, cutover checklist.

Cutover (only on your approval): apply migrations to production, set env vars on Vercel, switch the Vercel project to the Next.js build, activate cron jobs, submit sitemap. DNS doesn't need to change because the domain already points at Vercel.

---

## 11. Decisions I need from you (defaults I'll use if you approve as-is)

1. **Materials Supply page** (`/materials-supply`): off-mission for a verified-property platform. Default: keep the page and its requests table as-is under the same URL, unlinked from the main nav, until you decide.
2. **ROI calculator**: Default: keep as `/tools/roi-calculator` (useful SEO and lead magnet for investors).
3. **Old CRM tables** (leads, clients, viewings, consultant deal shares, nurture emails): Default: leave in place untouched; the new Command Center doesn't use them; decide on removal after launch.
4. **Accounts to open before Phase 2/4** (you do these; I'll document each step): Paystack (business verification), Termii, Meta WhatsApp Business (business verification + template approval), Cloudflare Turnstile keys, MapTiler key, AI provider key. **Owner decision 2026-12-09: the AI is OpenAI GPT-6 Luna** (`gpt-6-luna` via the OpenAI Responses API; `OPENAI_API_KEY`, `AI_MODEL`). Progress: see `docs/accounts-setup.md`.
5. **Price display**: NGN always; USD/GBP/CAD shown from admin-set rates with "indicative" label.

## 12. Known risks

- Nigerian title verification relies on manual registry searches (AGIS etc.); the site can record and show them but can't automate them.
- WhatsApp template approval and Paystack business verification can take days; Phases 2 and 4 can be built and tested in test mode meanwhile.
- Sonar's local coverage will be thinner than hoped if portals' terms rule out automated access; the manual capture path covers that.
- Replacing a 664-commit app: features not in this plan (saved-search alerts, shortlist emails, nurture sequences, IndexNow/Bing submit) are dropped unless you want them carried over. IndexNow is cheap to keep and I'll keep it.
