# IEEE Opportunity & Information Hub (Kerala)

A centralized, **AI-assisted and human-verified** opportunity & information platform built for engineering students across Kerala.

## Core Categories
1. **IEEE & IEEE PES Updates** — Section & Chapter announcements, calls for hosts, leadership meet-ups, contests.
2. **Emerging Technologies & Tech News** — Power systems, AI/TinyML, semiconductors, clean energy, and deep-tech updates.
3. **Scholarships** — IEEE PES, AICTE, National Scholarship Portal, and global student grants.
4. **Tech Events, Fests & Workshops** — Hackathons, flagship student congresses, fests, and bootcamps across Kerala.

## Architecture & Tech Stack
- **Frontend & Backend:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui + Radix primitives
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + SSR cookie auth)
- **AI Collection Pipeline:** Firecrawl REST API (`/v1/scrape`) + Google Gemini (`gemini-2.5-flash`) with deterministic fallback categorizer
- **Distribution:** Resend weekly digest + WhatsApp Business Cloud API adapter (future-ready stub)
- **Deployment:** Cloudflare Workers (OpenNext) + companion Cron Trigger Worker (`worker/cron-worker.ts`)

## Quick Start (Local Development)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable/anon key |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical URL used in digest email links |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Required for cron-triggered pipeline & digest routes |
| `FIRECRAWL_API_KEY` | Server-only | Firecrawl API key for scraping sources |
| `GEMINI_API_KEY` | Server-only | Gemini API key for summaries & categorization |
| `GEMINI_MODEL` | Server-only | Defaults to `gemini-2.5-flash` |
| `RESEND_API_KEY` | Server-only | Resend API key for weekly email digest |
| `NEWSLETTER_FROM_EMAIL` | Server-only | Verified sender address in Resend |
| `WHATSAPP_API_TOKEN` | Server-only | Optional future WhatsApp Cloud API token |
| `WHATSAPP_PHONE_NUMBER_ID` | Server-only | Optional future WhatsApp sender ID |
| `CRON_SECRET` | Server-only | Bearer token protecting cron endpoints |

### 3. Database Schema & Admin User Setup
The schema migration lives in [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql).

If connecting a fresh Supabase project:
1. Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor.
2. Run `supabase/seed.sql` to populate the 4 categories, 6 data sources, sample published opportunities, and verification queue items.
3. Create your admin user in **Supabase Auth → Users → Add User**.
4. Promote that user to `admin` in the SQL Editor (the trigger defaults every new signup to `editor` for safety):
   ```sql
   update public.users set role = 'admin' where email = 'you@example.com';
   ```

### 4. Run the development server
```bash
npm run dev
```
- Public site: `http://localhost:3000`
- Admin dashboard: `http://localhost:3000/admin` (redirects to `/admin/login`)

## AI Collection Pipeline & Human Verification Flow
1. **Trigger:** Manually from `/admin/pipeline`, per-source from `/admin/sources`, or automatically **every 12 hours** (`0 */12 * * *` — `05:30 IST` & `17:30 IST`) via Cloudflare Cron Trigger (`POST /api/pipeline/run`).
2. **Scrape:** Firecrawl extracts clean Markdown (`onlyMainContent: true`) from active `data_sources`.
3. **Summarize & Categorize:** Gemini returns structured JSON (`title`, `summary`, `categorySlug`, `confidence`, `tags`, `deadline`, `eventDate`, `location`, `organizer`). If `GEMINI_API_KEY` is omitted, a deterministic keyword fallback keeps the workflow testable.
4. **Duplicate Detection:** Normalized URL, content hash fingerprint, and Jaccard title similarity (`>= 0.68`) flag possible duplicates in `verification_queue`.
5. **Human Approval Gate:** Items **never** auto-publish. Editors review raw content, edit the AI summary, adjust metadata, and either **Approve & Publish** or **Reject**.

## Automated Weekly Newsletter Digest
- Endpoint: `POST /api/newsletter/digest` (protected by staff session or `Authorization: Bearer <CRON_SECRET>`).
- Schedule: Every Monday at `04:00 UTC` (`09:30 IST`).
- When `RESEND_API_KEY` is unset, digest runs are logged with `status: "simulated"` so you can safely preview/test from `/admin/pipeline`.
- WhatsApp alerts are pre-wired with opt-in fields on `subscribers` and a typed adapter in `src/lib/newsletter/whatsapp.ts`.

## Deploying to Cloudflare Workers (OpenNext + Cron Triggers)
1. Install Cloudflare tooling:
   ```bash
   npm install -D @opennextjs/cloudflare wrangler
   ```
2. Set production secrets on the main app Worker:
   ```bash
   npx wrangler secret put NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put FIRECRAWL_API_KEY
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put NEWSLETTER_FROM_EMAIL
   npx wrangler secret put CRON_SECRET
   ```
3. Build and deploy the Next.js app:
   ```bash
   npm run cf:build
   npm run cf:deploy
   ```
4. Deploy the companion Cron Trigger Worker (from `worker/`):
   ```bash
   cd worker
   npx wrangler secret put CRON_SECRET
   npx wrangler deploy
   ```
   Update `APP_BASE_URL` in `worker/wrangler.jsonc` to your deployed app URL before deploying.

## Security Highlights
- **Row Level Security (RLS)** enabled on every table in `public`.
- Public (`anon`) can only `SELECT` published opportunities, `SELECT` categories, and `INSERT` new newsletter subscribers (never read subscriber emails).
- Internal role helper functions (`private.is_admin()`, `private.is_staff()`) live in a non-exposed `private` schema with `set search_path = ''`.
- New user trigger never trusts `user_metadata` for roles.
- Server-side session verification uses `supabase.auth.getUser()` rather than `getSession()`.
- External links validated to `http:` / `https:` only; Markdown renderer avoids `dangerouslySetInnerHTML`.

## Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
```
