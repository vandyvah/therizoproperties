# Phase 3 report: the distressed-property program

10 December 2026. Branch `claude/therizo-platform-rebuild-03a84b`. Nothing deployed; DNS and hosting unchanged.

Checks: lint clean, typecheck clean, **98 tests pass** (25 new: 15 database-rule tests, 7 offer-calculator tests, 3 pipeline tests), production build passes.

## 1. What was built

**Company details (owner, 10 Dec)**: legal name is now **Therizo Property Development Ltd** across the site, schema.org, invoices, footer, privacy and terms. About page: **Viktor Uzoukwu, President & Founder** and **Adebayo Solomon Aroyehun, Chief Executive Officer**. The four Termii letters were regenerated with the new name, signed by Viktor Uzoukwu (President & Founder), and dated 10 December 2026.

**For sellers (public)**
- **Sell to Therizo** now saves submissions. Fields: owner details, location, type, condition, reason, asking price, timeline, documents held, optional photos (up to 8) and a consent checkbox. The exact consent wording and the time are stored with each submission.
- Photos are shrunk in the browser (longest side 1,600 px, about 300 KB) so they upload quickly on slow mobile data. The server checks each file's first bytes, not just its name. Photos go to a **private** bucket; only staff see them and they are never published.
- Protection: Cloudflare Turnstile, a hidden honeypot field, and a limit of 3 submissions an hour per visitor (by salted IP hash; the IP itself is never stored).
- Emails: the seller gets a reference number and what happens next, with a warning about impersonators; staff get an alert with a link.
- Privacy notice: photos added, and the retention period (24 months for submissions we don't take forward).

**For staff (Command Center)**
- **Sell submissions** queue, with filters for To review, Became deals, Declined and Spam. Each submission page shows the details, the seller's photos (5-minute links), the consent record, an **Open a deal** button and a status setting. Declining requires a note.
- **Deals** kanban with the brief's stages: New → Reviewing → Title check → Inspection booked → Offer made → Under contract → Acquired → Renovating → Listed → Sold. Each column shows its count and value. Drag a card to move it; the database checks every move. Dropped deals leave the board and appear in a "Recently dropped" list.
- **Deal page**:
  - money summary and realised profit;
  - the **offer calculator**;
  - details form, including the fields the public listing will show;
  - private files (upload to a private bucket, 5-minute links);
  - the seller's photos, marked review-only;
  - notes;
  - a stage control (keyboard- and phone-friendly);
  - full history.
- **Offer calculator**:
  - Inputs: resale value after works, repairs plus contingency, legal and title fees, searches, holding cost per month, finance cost, selling fees and target profit.
  - It gives a suggested maximum offer, rounded down to the nearest ₦100,000. It also compares that with the seller's asking price and says plainly when a deal doesn't work.
  - Results update as you type and are labelled "Estimate". Saving recomputes on the server and keeps the inputs, results and assumptions in an unchangeable history.
  - Default assumptions are editable at **Deals → Offer calculator assumptions**. They are marked **sample figures** until you save your own.
- **Listed → Therizo Owned**: moving a deal to Listed creates a Therizo Owned listing in the verification queue. Therizo pays itself no fees; the free verification and the 365-day listing period are recorded. The listing is **not public until it passes all six checks**, the same as any lister's. Stepping back from Listed takes the listing down; Sold marks it sold and removes it from the site.
- Overview: new tiles for submissions to review and the open pipeline's value.

**Rules enforced in the database (tested)**
- Submissions can be written only by the server and read only by staff. No consent record, no submission.
- Deals, notes, files, history and offer calculations are staff-only. History and offer calculations can't be edited or deleted.
- Moving a deal to Acquired or later needs the purchase price. Dropped needs a reason; Sold needs the sale price.
- Listed needs these listing facts first: title, type, title type, city, area and list price.
- A Therizo Owned listing is created "submitted", never live. It becomes public only through the normal verification approval.
- Every staff change is written to the audit log.
- Retention: the daily job deletes declined and spam submissions after 24 months, photos first.
- Sample data: `purge_sample_data()` removes only rows marked sample, with their history; real records are untouchable.

## 2. Files

- **Created**
  - Database: `supabase/migrations/20261210120000_platform_distressed.sql`.
  - Sample data (not a migration): `supabase/samples/phase-3-distressed-sample.sql`.
  - Tests: `supabase/tests/distressed-rules.test.ts`, `src/lib/offer.test.ts`, `src/lib/deals.test.ts`.
  - Logic: `src/lib/offer.ts` (calculator), `src/lib/deals.ts` (stages, labels, value), `src/lib/sell.ts` (stores submissions and photos).
  - Staff screens: `src/app/command-center/deal-actions.ts`, `submissions/page.tsx`, `submissions/[id]/page.tsx`, `deals/page.tsx`, `deals/[id]/page.tsx`, `deals/assumptions/page.tsx`.
  - Components: `src/components/command-center/{deal-board, move-deal-form, offer-calculator, deal-uploader}.tsx`, `src/components/forms/photo-picker.tsx`.
- **Modified**
  - `src/app/actions.ts` (Sell to Therizo is saved), `src/components/forms/sell-form.tsx`, `src/lib/forms.ts`, `src/lib/notify.ts`.
  - `src/app/command-center/layout.tsx` and `page.tsx`, `src/app/api/jobs/expire-listings/route.ts`, `src/app/privacy/page.tsx`, `src/app/sell-to-therizo/page.tsx`.
  - `next.config.ts` (upload limit 25 MB for the form without JavaScript), `.env.example`, `supabase/tests/harness.ts`.
  - Company name and leadership: `src/lib/site.ts`, `src/lib/seo.ts`, `src/app/about/page.tsx`, `src/app/account/(lister)/invoices/page.tsx`, `src/data/sample-listings.ts`, `docs/accounts-setup.md`, `docs/rebuild-plan.md`, `docs/termii-letters/*`.

## 3. Tables, settings and setup

- **New tables:** `sell_submissions`, `sell_submission_photos`, `acquisitions` (the pipeline; the old CRM `deals` table is untouched), `acquisition_notes`, `acquisition_files`, `acquisition_activity`, `offer_calcs`.
- **New view:** `acquisition_pipeline` (count and value by stage).
- **New functions:** `convert_submission`, `purge_sample_data`, `expired_sell_submissions`.
- **New private storage buckets:** `sell-photos` and `acquisition-files`.
- **New settings:** `offer_assumptions` (sample until saved) and `therizo_owned_listing_days` (365).
- **New env var:** `RATE_LIMIT_SALT` (optional; falls back to `JOBS_SECRET`).
- **Emails:** two new seller/staff emails (submission received, staff alert) and a staff alert when a Therizo Owned listing is created. They use the Resend setup from Phase 2.

To switch on (needs your approval, with the Phase 2 migrations):
1. Apply the migration to Supabase.
2. Optionally load the sample file on a staging branch to review the screens. Remove it with `select purge_sample_data();`.
3. Set your own offer assumptions in the Command Center.

## 4. Redirects

No new URLs replace old ones in this phase; the Phase 1 redirect map stands. The new staff pages are under `/command-center` (signed-in staff only, not indexed).

## 5. Sonar

Not part of this phase (Phase 4). The pipeline already accepts `source = 'sonar'`, so sonar leads can move straight into deals.

## 6. Risks and manual checks

- **The database rules are tested on in-process Postgres (PGlite), not on Supabase itself.** Docker is still down on this PC. Run the migration on a Supabase branch and click through the screens before going live.
- **The staff screens were checked with sample data on a temporary page (since deleted), not against a live database.** Saving, file uploads and photo links need a click-through on staging.
- **The calculator's default figures are samples:** 5% legal, 3% consent and registration, ₦500,000 searches, ₦250,000 a month for 6 months, 5% selling fees, 20% target profit. Check them with your lawyer and accountant.
- Dragging cards works with a mouse, not on touch screens. On a phone, staff move a deal from its own page.
- **Privacy notice to fix in Phase 4:** it still says "staff review everything before it is sent" for AI-drafted messages. Your 9 December decision is that outreach sends automatically, like Vandyvah, so the wording will be corrected with the outreach module.
- **The Airtel letter PDF wasn't replaced:** the old file was open in Acrobat. Close Acrobat and it can be regenerated. The other three PDFs and all four Word files are updated.
- **Letters:** the RC number and incorporation date are still blank (highlighted) and need filling in.
