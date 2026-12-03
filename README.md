# CommonWire

> Docs: [User manual](docs/USER_MANUAL.md) · [Self-hosting guide](docs/SELF_HOSTING.md) · Live: https://commonwire.civicplexus.org (try `/demo`, register at `/register`).

**Free, open-source (MIT) municipal communications, public information and community marketing platform.**
Build and share marketing plans, write a notice once and publish it to the web, email, SMS and social,
run crisis communications, and keep a tamper-evident public records archive — all WCAG 2.1 AA.

Ships with seed data for the sample **City of Oakridge**, so every screen is testable on first load.

## Modules

| Module | Where |
| --- | --- |
| Marketing plans (templates: annual, crisis, bond/budget; tactics linked to the composer; read-only share links; CSV/JSON/PDF export) | `/admin/plans`, `/share/plan/:token` |
| Create-once composer (web + RSS/JSON feed, 160-char SMS, HTML email with segments, social kit with downloadable OG cards) | `/admin/composer` |
| Plain-language & accessibility linter (grade level, alt text, links) that blocks publishing on errors | composer sidebar |
| Approval workflow: Department Drafter → PIO Reviewer → Publisher, version history, audit log | composer, `/admin/records` |
| Language access: translation with required human review; resident language picker | composer "Translation" tab |
| Crisis mode: alert banner (Info/Advisory/Emergency, expiry), holding statements, logged fast-track, after-action reports | `/admin/crisis` |
| Media relations: contacts, press release distribution, inquiry tracker | `/admin/media` |
| Brand asset library | `/admin/assets` |
| Resident newsroom with filters, calendar (.ics), campaign microsites, surveys | `/`, `/calendar`, `/campaigns/:slug` |
| Subscription center: email/SMS, topics, zones, double opt-in, TCPA consent records, CAN-SPAM footer, 1-click unsubscribe | `/subscribe` |
| Public communications archive: SHA-256 hash chain, retention schedules, legal holds, CSV/PDF export | `/archive` |
| Privacy-first analytics | `/admin` |

## White-label in one file

Edit **`src/city.config.ts`**: city name, seal/logo URL, primary/secondary colors, emergency banner accent,
contact info, timezone, population, active departments, neighborhoods and languages.
Check any new brand color against white text for 4.5:1 contrast (WCAG AA).

## ADA Title II compliance dates

The U.S. DOJ ADA Title II web rule requires WCAG 2.1 AA for state and local government web content:
- **April 26, 2027** — public entities with a total population of 50,000 or more.
- **April 26, 2028** — public entities under 50,000 and special district governments.

## Quick start

```sh
bun install    # or npm i
bun run dev    # http://localhost:8080
bun run test
```

The demo runs entirely in the browser (data saved to localStorage, "Reset demo data" in the staff console).
For production, connect Supabase:

## Deploy: Vercel / Netlify + Supabase

1. Create a Supabase project. Run `supabase/schema.sql` in the SQL editor (tables, RLS, append-only hash-chained archive trigger).
2. Set environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (public), and server-only provider keys below.
3. Import the repo in Vercel or Netlify. Build command `bun run build`. The app is a TanStack Start (SSR) app; use the platform's Nitro preset if prompted.

## Docker self-host

```sh
docker build -t commonwire .
docker run -p 3000:3000 --env-file .env commonwire
```

## Single sign-on (Microsoft Entra ID)

1. In Entra ID → App registrations, register "CommonWire". Redirect URI: `https://<your-supabase>.supabase.co/auth/v1/callback`.
2. Create a client secret. In Supabase → Auth → Providers → Azure, paste the client ID, secret and tenant URL `https://login.microsoftonline.com/<tenant-id>`.
3. Set the `VITE_SUPABASE_*` variables. The "Sign in with Microsoft" button in the staff console then uses `signInWithOAuth({ provider: "azure" })` (`src/lib/sso.ts`).
4. Map staff to roles in the `user_roles` table (`drafter`, `reviewer`, `publisher`).

## Delivery providers (bring your own)

Adapters live in `src/lib/delivery/`. Set server-only secrets:
- SMS: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
- Email: `EMAIL_PROVIDER=sendgrid|ses`, `EMAIL_FROM`, `SENDGRID_API_KEY` or `SES_RELAY_URL` + `SES_RELAY_KEY`
- Social direct posting: add an adapter per platform (X, Facebook/Instagram Graph, Nextdoor Public Agency API). Without keys, staff copy text and download cards.

## Translations

UI strings: `src/i18n/<lang>.json`. Add a language by copying `en.json` and listing it in `city.config.ts`.

## Project health

[CONTRIBUTING](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Governance](GOVERNANCE.md) · [Security](SECURITY.md) · [License (MIT)](LICENSE)
