<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## CommonWire rules
- Multi-city: each city is a row in `cities` (config jsonb) served under `/$city`; components read it via `useCity()` (`src/lib/city-context.tsx`), `src/city.config.ts` only holds the type and defaults. Never hard-code city specifics. Why: many cities share one deployment.
- Every city-owned row carries `city_id`; RLS uses `is_city_staff`/`has_city_role` over `city_staff` (`user_roles` is deprecated). Why: per-city isolation.
- Each city's email/SMS credentials live encrypted (AES-GCM, `PROVIDER_CREDENTIALS_KEY`) in `city_delivery_providers`, service-role only, never returned to clients. Why: cities bring their own accounts safely.
- Demo accounts (`@demo.commonwire.org`, created by `startDemo`) are staff on Oakridge and blocked server-side from settings/registration. Why: public sandbox without abuse of providers.
- Never call `auth.signInWithPassword` on `supabaseAdmin`; use a fresh `publicClient()`. Why: it replaces the service-role session and breaks RLS bypass.
- User manual and self-hosting guide live in `docs/*.md` and render in-app via `?raw`. Why: one source for repo and site.
- Data lives in Lovable Cloud: content docs in `civic_docs` (collection,id,jsonb), plus `archive`, `subscribers`, `feedback`, `delivery_log`. `src/lib/store.tsx` loads via RLS and persists diffs; never keep app data in localStorage (only the language preference). Why: shared persistent data.
- Archive hashes are computed by the DB trigger `archive_guard` (pipe-joined payload, SHA-256, chained per city); `entryPayload` in civic-logic must match it. Why: tamper evidence the client can't forge.
- Subscriber sign-up/confirm/unsubscribe and shared-plan reads go through server functions in `src/lib/civic.functions.ts` (service role); staff role checks are server-side. Why: PII never reachable by anon.
- Product name is CommonWire; the city identity still comes from city.config.ts. Why: white-label platform vs. city brand.
- Archive entries are only ever appended via `appendArchive` (SHA-256 hash chain); never mutate title/body/hash of existing entries. Why: tamper evidence for public records.
- Publishing is blocked when `lintContent` reports errors. Why: WCAG/plain-language gate.
- Subscriber PII never appears in public routes, feeds or the archive. Why: privacy/TCPA.
- Delivery providers are adapters in `src/lib/delivery/` (server-only `.server.ts`). Why: cities bring their own accounts.
