# Cutover checklist: moving therizoproperties.com to the new Therizo platform

Nothing on this list is done until the owner says "go". The current site, its DNS and its Vercel hosting stay as they are until then. The domain already points at Vercel, so **DNS does not change**: the cutover switches which build the Vercel project serves.

Tick each line in order. "Owner" marks a step only the owner can do (passwords, keys, payments, accepting terms).

## A. Before the day (any time beforehand)

- [ ] **Search Console export (owner or with the owner).** Google Search Console → Pages → export the indexed URLs. Every URL must be in the redirect map (`src/lib/redirects.ts`) or still exist. The 18 URLs of the old sitemap are already covered by a test.
- [ ] **Backups.** Supabase → Database → Backups: confirm a backup from today exists (or take one). Vercel: note the current production deployment's ID so it can be promoted back in one click.
- [ ] **Preview deployment.** Push the branch; Vercel builds a preview. Run on the preview URL:
  - `node scripts/seo-audit.mjs https://<preview>.vercel.app` (must print "No errors").
  - Lighthouse mobile on home, /properties, one listing, one area, the price report. Target 90+ performance with real photos.
  - Sign up, list a property with test Paystack keys, verify it in the Command Center, see it go live.
- [ ] **Accounts ready (owner).** See `docs/accounts-setup.md`: Paystack live keys (business activated), Termii sender ID "Therizo" approved, Resend key, Turnstile keys, Meta WhatsApp number registered, OpenAI key with a daily cap.
- [ ] **Real listings.** At least a few verified, paid listings exist (sample data is hidden automatically once the database is connected; with no live listings the site shows empty states, which is honest but thin).

## B. On the day

1. [ ] **Migrations (with the owner's go).** Apply the `20261209…` to `20261212…` migrations to the production Supabase project, in order. Old tables are left untouched. Then check: Supabase → Advisors → Security shows no new errors.
2. [ ] **Vault secret.** Store `jobs_secret` in Supabase Vault (same value as `JOBS_SECRET`) so the scheduled jobs can call the site.
3. [ ] **Environment variables (owner pastes the secret ones).** Vercel → Project → Settings → Environment Variables, Production. All names are in `.env.example`:
   `NEXT_PUBLIC_SITE_URL` (https://therizoproperties.com), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY`, `TERMII_API_KEY`, `TERMII_SENDER_ID`, `TERMII_BASE_URL`, `TERMII_CHANNEL`, `WHATSAPP_*`, `OPENAI_API_KEY`, `AI_MODEL`, `UNSUBSCRIBE_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `STAFF_NOTIFY_EMAIL`, `JOBS_SECRET`, `OTP_PEPPER`, `RATE_LIMIT_SALT`, `INDEXNOW_KEY`, and optionally `NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORMS`.
4. [ ] **Webhook.** Paystack → Settings → API Keys & Webhooks: webhook URL `https://therizoproperties.com/api/webhooks/paystack`. (There is no WhatsApp webhook yet: WhatsApp sending stays held until Meta approves a message template, and replies are handled in the WhatsApp app.)
5. [ ] **Switch the build.** Vercel → Project → Settings → Build: framework Next.js, build command `npm run build`. Merge the branch to `main` (or promote the tested preview) so production serves the new build.
6. [ ] **Scheduled jobs.** Confirm in Supabase → Integrations → Cron that `therizo-platform-expire-listings` (daily 05:00 UTC) and `therizo-platform-outreach-send` (every 15 minutes) are active. The daily job also freezes each month's price report edition on its first run of the month.

## C. Straight after

- [ ] **Smoke test** on https://therizoproperties.com: home, search, a listing, an area, `/reports/abuja-property-price-report`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/indexnow-key.txt`, sign in, the Command Center.
- [ ] **Old URLs.** Open five old URLs from the Search Console export: each must reach the right page in one redirect.
- [ ] **Search verification still works.** `/google2e061b228abc1074.html`, `/google92982f5a15c6c4fe.html`, the long `.txt` file and `/pinterest/` are still served from `public/`; the `google-site-verification` meta tag is in every page head.
- [ ] **Sitemap.** Search Console → Sitemaps → submit `https://therizoproperties.com/sitemap.xml`. Bing Webmaster Tools → import from Search Console, then submit the same sitemap.
- [ ] **IndexNow.** Make one listing change in the Command Center; Bing Webmaster Tools → IndexNow should show the URLs within a day.
- [ ] **Rich results.** Google's Rich Results Test on a listing, a guide and the price report (once its data is real).
- [ ] **Run the audit on production:** `node scripts/seo-audit.mjs https://therizoproperties.com`.

## D. Watch for two weeks

- Search Console → Pages: "Not found (404)" and "Page with redirect" counts. A new 404 for an old URL means a missing redirect: add it to `src/lib/redirects.ts`.
- Search Console → Performance: clicks and impressions against the two weeks before.
- Vercel → Logs: 5xx errors. Supabase → Logs: failed jobs.
- Paystack test of one real low-value plan payment by the owner.

## Rolling back

Vercel → Deployments → the old production deployment noted in A → **Promote to production**. The new migrations only added tables, views and functions; the old site never reads them, so they can stay. Nothing in DNS needs undoing.
