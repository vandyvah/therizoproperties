# Phase 2 report: listers, payments, verification

Date: 2026-12-09. Branch: `claude/therizo-platform-rebuild-03a84b`. Not committed, not deployed. The live site, DNS and Vercel are unchanged.

Checks: lint clean, typecheck clean, **73 tests pass** (11 files, including 16 database rule tests), production build passes.

## 1. What was built

**For listers (owners, agents, developers)**
- Sign up, sign in, email confirmation (`/sign-up`, `/sign-in`, `/auth/confirm`). Turnstile on sign-up.
- Phone confirmation by SMS code (`/account/verify-phone`): codes are hashed, last 10 minutes, at most 5 tries and 5 sends an hour.
- Dashboard (`/account`) listing each property with its status and the next step.
- Add or edit a property (`/account/listings/new`, `/account/listings/[id]`): details, photos (at least 3), documents (title, ID, mandate for agents). The private street address is never shown publicly.
- Submit for verification. Blocked until phone confirmed, 3 photos, title document and ID are in.
- Pay (`/account/listings/[id]/pay`): verification fee, listing period (30/60/90 days), featured boost. Paystack checkout. The return page waits for the webhook and never marks anything paid itself.
- Invoices (`/account/invoices`), numbered THZ-YYYY-n.

**For Therizo staff (Command Center)**
- Overview: live listings, waiting for verification, oldest waiting, paid this month.
- Verification queue, then one page per listing: private address, lister details, documents via 5-minute signed links, photos plus an inspection-photo uploader, the six checks (result, private reference, public note, staff notes), the decision (approve / needs info / reject, with a public reviewer label), sponsorship (free days with a recorded reason), payments, history.
- Plans and prices: edit names, prices and "on sale"; switch prices between SAMPLE and final.

**Rules enforced in the database (not the browser)**
- A listing is public only when it is live AND verified AND paid AND not expired. Only the system can set "live".
- Approval is refused while any check is pending or failed. Verification needs a paid fee or a recorded waiver.
- Verified facts (price, title type, size, area) can only be changed by staff once verified.
- Money tables cannot be written from the browser. Payments are marked paid only by the signed Paystack webhook, after re-checking the payment with Paystack's API; replays are ignored; wrong amounts or currency are refused.
- The listing period starts on the day of verification, not the day of payment.
- Re-verification is due every 6 months (setting); overdue listings drop out of public view.
- Daily expiry job, with 7-day and 1-day reminder emails.
- Every staff change goes to the audit log; the verification history is append-only.

**Site changes**: "Sign in" in the header and mobile menu; "List your property" buttons now go to sign-up.

## 2. Files

- Database: `supabase/migrations/20261209120000_platform_listings_payments_verification.sql`, `…120100_platform_jobs.sql`, `…120200_platform_areas.sql`.
- Database tests: `supabase/tests/harness.ts`, `supabase/tests/go-live-rules.test.ts` (in-process Postgres, PGlite).
- Supabase clients and auth: `src/lib/supabase/*`, `src/lib/auth.ts`, `src/proxy.ts`.
- Payments: `src/lib/payments/provider.ts`, `src/lib/payments/paystack.ts`, `src/lib/billing.ts` (+ `billing.test.ts`), `src/app/api/webhooks/paystack/route.ts`.
- Messages: `src/lib/messaging.ts`, `src/lib/messaging-format.ts`, `src/lib/notify.ts`, `src/lib/otp.ts`, `src/lib/turnstile.ts`.
- Jobs: `src/lib/jobs.ts`, `src/app/api/jobs/expire-listings/route.ts`.
- Lister screens: `src/app/sign-in`, `src/app/sign-up`, `src/app/auth/confirm`, `src/app/account/(lister)/*`, `src/app/account/actions.ts`, `src/components/account/*`, `src/lib/listing-form.ts`, `src/lib/listing-status.ts`, `src/lib/area-options.ts`.
- Staff screens: `src/app/command-center/*` (layout, overview, verification queue, `verification/[id]`, plans), `src/app/command-center/actions.ts`, `src/components/command-center/staff-form.tsx`.

## 3. Tables, settings and setup

New tables: cities, areas, listings, listing_media, listing_documents, verifications, verification_checks, verification_events, plans, orders, order_lines, payments, entitlements, invoices, webhook_events, phone_otps, notifications_log, settings. Storage: `listing-media` (public, images) and `listing-documents` (private).

New env vars (documented in `.env.example`): `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `STAFF_NOTIFY_EMAIL`, `TERMII_API_KEY`, `TERMII_SENDER_ID`, `TERMII_CHANNEL`, `JOBS_SECRET`, `OTP_PEPPER`, Turnstile keys.

To switch on (needs your approval):
1. Apply the three migrations to the Supabase project.
2. Put the env vars in Vercel (Preview first).
3. Paystack dashboard: webhook URL `https://<site>/api/webhooks/paystack`.
4. Store `site_url` and `jobs_secret` in Supabase Vault, then activate the cron job `therizo-platform-expire-listings`.
5. Give yourself the staff role (one `user_roles` row).
6. Replace the SAMPLE prices in Plans and prices, then mark them final.

Without keys, SMS and email are logged rather than sent, and checkout says payments are not set up. Nothing breaks.

## 4. Redirects

No new redirects in this phase. The Phase 1 map stands. `/account/*` now needs sign-in, except `/account/favourites`.

## 5. Sonar sources

Not part of this phase (Phase 4). Decided today: research is done by Claude in chat and loaded with sources; GPT-6 Luna only writes; outreach sends automatically like Vandyvah, with the on/off switch, daily cap, quiet hours, suppression list and STOP line. Sonar properties still need owner consent and full verification before they appear.

## 6. Risks and open items

- **Not yet tested end to end against a real database.** Docker Desktop's engine is not starting on this PC, so the database rules were tested on an in-process Postgres instead (16 tests). Run the full flow on Supabase Preview before going live.
- Prices are SAMPLE until you set them.
- Paystack and Termii still need their keys (your passwords). WhatsApp API is blocked by the number sitting in another business portfolio.
- Payout and refunds are manual in the Paystack dashboard for now.
- Public property pages still show the sample listings; switching them to read live listings from the database is the first step of the next phase.
