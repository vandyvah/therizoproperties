# Therizo

Nigeria's verified-only property platform: every listing is title-searched, survey-checked, matched to its lister and inspected before it goes live. Abuja first, then Lagos and Port Harcourt.

This branch is the rebuild of therizoproperties.com. The plan, redirect map and data model are in [docs/rebuild-plan.md](docs/rebuild-plan.md). The previous README (old site copy, company structure, remuneration) is kept at [docs/company-and-legacy-copy.md](docs/company-and-legacy-copy.md).

## Stack

- Next.js 16 (App Router) with React 19 and TypeScript (strict)
- Tailwind CSS v4 (tokens in `src/app/globals.css`)
- MapLibre GL with OpenFreeMap tiles (no API key)
- Supabase (Postgres, Auth, Storage, RLS) from Phase 2
- Vitest for unit tests

## Run it

Requires Node 22 or later.

```bash
npm ci
cp .env.example .env.local   # fill in values; Phase 1 runs without any
npm run dev                  # http://localhost:3000
```

`npm run check` runs lint, typecheck, tests and a production build. CI and Vercel should run the same.

## Where things are

| Path | What |
|---|---|
| `src/app/` | Routes. Listing URLs are `/properties/{city}/{area}/{slug}-{id}`. |
| `src/lib/site.ts` | Name, address, phone, email, WhatsApp: the single source for NAP. |
| `src/lib/redirects.ts` | 301 map from the old site's URLs. `src/proxy.ts` returns 410 for retired pages. |
| `src/lib/listings.ts` | Search, filters and the go-live rule. Reads sample data in Phase 1; Supabase in Phase 2. |
| `src/data/` | Cities, areas and the **sample** listings (every one is marked `isSample`). |
| `src/content/` | Verification steps, guides, diaspora pages, plan prices (sample). |
| `src/lib/seo.ts`, `src/lib/sitemap.ts` | Metadata, JSON-LD and sitemaps. `/llms.txt` and `/robots.txt` are generated. |
| `scripts/copy-maplibre-worker.mjs` | Copies MapLibre's worker into `public/vendor/` (runs before dev and build). |
| `supabase/` | Database migrations and edge functions (existing; extended in Phase 2). |

## Rules the code enforces

- A listing is public only while it is verified and its paid plan is current (`isLive` now; Postgres RLS from Phase 2).
- Payments are confirmed only by a signed, idempotent webhook, never by the browser (Phase 2).
- Nothing is sent to an owner without staff approval, and no property found by the sonar is published without the owner's consent and full verification (Phase 4).
- Secrets live in environment variables only; see `.env.example`.

## Design system

Open `/design` (not indexed) to review colours, type, buttons, inputs and the listing card.
