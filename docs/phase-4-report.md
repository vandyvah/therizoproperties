# Phase 4 report: Command Center and the sonar

10 December 2026. Branch `claude/therizo-platform-rebuild-03a84b`. Nothing deployed; DNS and hosting unchanged.

Checks: lint clean, typecheck clean, **140 tests pass** (42 new: 18 database-rule tests and 24 unit tests), production build passes.

## 1. What was built

**How the sonar works (your decisions of 9 December)**
- **Research is done by Claude in chat**, from public pages only, and loaded into the Command Center (**Sonar → Load research**). Each find keeps its source link and the time it was found. Each load is logged as a run with zero AI cost.
- **Scoring is plain rules in code, 0–100**, with a reason for every sub-score:
  - property leads: discount to market, location, title, condition, resale speed and fit;
  - suppliers: distributor gap, demand, landed cost, certification and evidence.
- **De-duplication**:
  - a lead from the same page or the same property (address, or type, bedrooms and price) is skipped;
  - the same contact on another lead is linked, not dropped;
  - listings in the same area at a similar price show as possible matches.
- **GPT-6 Luna only writes**: outreach drafts, a 2–3 sentence lead summary, and reply classification.
  - It is given property facts only, never an email address or phone number.
  - Every call is logged with its tokens and cost, and calls stop at the daily spend cap (Settings, default US$1).
  - It never researches, verifies or decides.
- **Outreach sends automatically, as in Vandyvah**, every 15 minutes, within these limits:
  - one **Pause all outreach** switch;
  - automatic sending switched on per channel (all off to start);
  - a daily cap per channel (email 40, SMS 20, WhatsApp 20);
  - quiet hours, 20:00 to 08:00 Lagos time;
  - the permanent suppression list.
  - "Send now" by staff obeys the pause switch and the cap.

**Rules every message must follow (the database refuses otherwise)**
- It goes only to the contact the owner or agent **published for that sale**, stored with the page it came from.
- It names Therizo. Emails carry a signed unsubscribe link and a one-click unsubscribe header that mail apps use. SMS and WhatsApp carry "Reply STOP to opt out." The composer adds these lines; the database rejects any message without them.
- Nothing is queued or sent to anyone on the suppression list. Opting out cancels anything still waiting and marks the lead "opted out". A "STOP" reply opts the sender out automatically.

**Consent before publish**
- Staff make a **consent link** on a lead.
  - It is single-use and lasts 14 days. Only its hash is stored, so the link itself is shown once.
- The owner opens it, signs in or creates a free account (and comes straight back), checks or corrects the property facts, and ticks the consent statement.
  - That creates **their own draft listing** in their account. They then add their own photos and documents.
  - Photos from the advert are never kept or reused.
- **In the database:**
  - a sonar listing can be created only through this consent step;
  - it can't leave draft without a completed consent;
  - it then goes through verification and payment (or sponsorship) like any listing.
- Staff can instead **Move to deals** to treat the lead as a possible Therizo purchase.

**One inbox for the public forms (new)**
- Before this phase, enquiries, inspection requests, listing reports, fraud reports, contact messages and materials requests only showed "preview build" and were stored nowhere.
- They are now saved, with the Cloudflare check and a per-visitor hourly limit.
- Who gets an email:
  - the **lister** gets enquiries and inspection requests about their live listing;
  - the sender gets a reference number;
  - staff get everything.
- Listers can see the enquiries about their own listings, nothing else.
- A report can't be closed without a written decision.
- The Cloudflare widget now renders explicitly, so the report dialog (which opens after the page loads) gets its check too. Tested on a listing page: all three forms receive a token.

**Command Center**
- **Navigation:** Overview · Verification · Inbox · Sell submissions · Deals · Sonar · Suppliers · Plans · Settings · Audit log.
- **Overview, new tiles:** new enquiries, open reports, new sonar leads above the score threshold, leads in conversation, outreach queued and sent today.
- **Sonar:**
  - lead list (stage filters, score threshold, discount shown);
  - lead page:
    - facts with the source link;
    - "why it scores";
    - AI summary;
    - possible matches;
    - published contact;
    - composer (Draft with AI → edit → save, queue or send now);
    - message log with queue, send and cancel;
    - replies (log one, or let the AI classify it);
    - consent links (make, withdraw, status);
    - stage and reject reason;
    - Move to deals.
  - Load research (paste the batch from chat);
  - Sources and runs.
- **Suppliers:** opportunities list and supplier page:
  - evidence links;
  - landed-cost breakdown (CIF, duty, levies, VAT, clearing);
  - email composer, using the address on their own site only.
- **Settings:**
  - pause and resume;
  - per-channel switches and caps;
  - quiet hours;
  - AI spend cap with today's and the 30-day spend;
  - score threshold;
  - inbox retention;
  - which channels are connected;
  - add to the suppression list.
- **Audit log:** every staff change, filterable by record type and action, showing which fields changed.

**Privacy and retention (NDPA)**
- Privacy notice updated:
  - outreach can now be automatic;
  - the AI provider sees property facts only;
  - opt-outs are kept as a one-way code.
- The old line "staff review everything before it is sent" is removed.
- The daily job now also deletes:
  - closed inbox items after 24 months;
  - sonar leads untouched for 12 months, with their messages and consent links, unless they led to a deal or a listing.
- Opt-outs stay on the suppression list permanently.

**Sign-up return path:** someone who signs up from a consent link is returned to it after confirming their email and phone. Before this, they landed on the dashboard. The return address is checked so it can only point inside the site.

## 2. Files

- **Created**
  - Database:
    - `supabase/migrations/20261211120000_platform_sonar.sql` (sonar, outreach, suppression, consent, AI log);
    - `20261211120100_platform_inbox.sql` (inbox, retention purges, sample purge);
    - `20261211120200_platform_outreach_job.sql` (15-minute send job, inactive).
  - Sample data: `supabase/samples/phase-4-sonar-sample.sql`.
  - Logic in `src/lib/`:
    - `outreach.ts` (rules, opt-out lines, signed links, quiet hours);
    - `outreach-send.ts` (sending job and Send now);
    - `sonar-score.ts`;
    - `sonar-research.ts` (batch format);
    - `sonar-load.ts`;
    - `llm.ts` and `llm-prompts.ts`;
    - `inbox.ts`, `suppression.ts`, `consent.ts`, `sonar-labels.ts`.
  - Pages:
    - `src/app/consent/[token]/` (page, form, action);
    - `src/app/unsubscribe/` (page, forms, actions);
    - `src/app/api/unsubscribe/route.ts`;
    - `src/app/api/jobs/outreach-send/route.ts`;
    - Command Center: `sonar-actions.ts`, `inbox/`, `sonar/` (list, `[id]`, `load`, `sources`), `suppliers/` (list, `[id]`), `settings/`, `audit/`.
  - Components: `src/components/command-center/{outreach-composer, outreach-log, consent-link}.tsx`.
  - Tests:
    - `supabase/tests/sonar-rules.test.ts`;
    - `src/lib/{outreach, sonar-score, llm-prompts, sonar-research}.test.ts`;
    - a new `safeNext` test in `src/lib/urls.test.ts`.
- **Modified**
  - Forms and sign-up:
    - `src/app/actions.ts` (forms saved);
    - `src/components/forms/{form-shell, turnstile, simple-forms}.tsx`, `src/components/listing/contact-forms.tsx`;
    - `src/app/account/actions.ts`, `src/app/auth/confirm/route.ts`, `src/app/sign-up/page.tsx`, `src/components/account/auth-forms.tsx`.
  - Messages and jobs: `src/lib/messaging.ts` (email headers), `src/lib/notify.ts`, `src/app/api/jobs/expire-listings/route.ts`.
  - Command Center: `src/app/command-center/{layout, page}.tsx`.
  - Other:
    - `src/app/privacy/page.tsx`;
    - `src/lib/{format, urls}.ts`;
    - `.env.example`;
    - `supabase/tests/{harness.ts, distressed-rules.test.ts}`.

## 3. Tables, settings and setup

- **New tables:**
  - sonar: `sonar_sources`, `sonar_runs`, `sonar_items`, `property_leads`, `supplier_leads`, `duty_rates`;
  - outreach and consent: `suppression_list`, `outreach_messages`, `outreach_replies`, `consent_requests`;
  - other: `llm_calls`, `inbox_items`.
- **Listing status guard extended** for consent; the go-live rules are unchanged.
- **New settings:**
  - `outreach_paused`, `outreach_auto_send` (all off), `outreach_daily_cap`, `outreach_quiet_hours`;
  - `llm_daily_cap_usd` (1), `sonar_score_threshold` (60);
  - `inbox_retention_months` (24), `outreach_retention_months` (12).
- **Duty rates** are seeded as **SAMPLE** figures. Check them against the current Nigeria Customs tariff before quoting.
- **New env vars:**
  - `UNSUBSCRIBE_SECRET`: required before any outreach can be saved or sent;
  - optional `AI_PRICE_INPUT` / `AI_PRICE_OUTPUT`;
  - `OPENAI_API_KEY` and `AI_MODEL` were already documented.

To switch on (needs your approval, with the Phase 2 and 3 migrations):
1. Apply the three migrations.
2. Set `UNSUBSCRIBE_SECRET` and `OPENAI_API_KEY` in Vercel.
3. Switch on the cron jobs at cutover.
4. Optionally load the sample file on a staging branch, and remove it with `select purge_sample_data();`.
5. Once a channel is connected and tested, switch on its automatic sending in Settings.

## 4. Redirects

No old URLs change. New public URLs:
- `/consent/<token>`: not indexed;
- `/unsubscribe`: now works, also with signed links;
- `/api/unsubscribe`: one-click.

## 5. Sonar sources

| Source | Status | Why |
|---|---|---|
| Research in chat (Claude) | **On** | Your decision of 9 Dec: public pages only, no logins or CAPTCHAs, robots.txt respected, no photos kept. |
| Staff capture (paste a link) | **On** | Manual entry, still scored and de-duplicated. |
| Building-tech makers without a Nigerian distributor | **On** (research in chat) | From makers' own "where to buy" pages; evidence links kept. |
| Newspaper public notices (RSS) | Off | Each paper's terms to be reviewed first; add feeds in the source's settings. |
| AMCON asset disposals | Off | robots.txt and terms to be reviewed. |
| Bank and mortgage-lender disposals | Off | Needs your approved list of banks, then a per-bank review. |
| Property portals and classifieds | **Skipped** | The main portals' terms forbid automated collection. Staff capture and research in chat cover them. |
| Diaspora demand signals | Off | Aggregate trends only; planned with the Phase 5 search data. |

A source can only be switched on once the date its terms and robots.txt were reviewed is recorded. No automatic scrapers were built: by your decision, research happens here, in chat.

## 6. Risks and manual checks

- **Rules tested on in-process Postgres (PGlite), not Supabase itself.** Docker is still down. Run the migrations on a Supabase branch and click through.
- **Staff screens were checked with sample data on a temporary page (since deleted), on mobile and desktop.** Sending, the AI writer and consent need a staging click-through with real keys.
- **WhatsApp outreach is held** until a message template is approved by Meta. The channel shows "needs an approved template" and nothing is sent.
- **SMS outreach and the sender ID:** the Termii sender ID being registered is **transactional** (codes and notifications), as the network letters state. Outreach to owners is promotional. Before SMS outreach is switched on:
  - it needs a promotional route, or Termii's confirmation that it is allowed;
  - numbers on Do-Not-Disturb can't receive promotional SMS.
  - Email outreach doesn't have this limit.
- **Replies arrive in the shared mailbox and phone, not in the app.** Staff log them on the lead (a "STOP" there opts the person out). Automatic inbound handling is a later step.
- **gpt-6-luna prices** are taken as $0.10 / $0.50 per million tokens. Check them on your OpenAI billing page; the cost log and the cap use these numbers.
- **Duty rates are samples.**
