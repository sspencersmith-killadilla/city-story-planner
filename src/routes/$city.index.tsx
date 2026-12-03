import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Megaphone, Rss } from "lucide-react";
import { type DepartmentId } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { fmtDate, PostCard } from "@/components/civic/PostCard";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";
import type { Audience } from "@/lib/types";

type Search = { dept?: string; aud?: string; from?: string };

export const Route = createFileRoute("/$city/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["dept"] === "string" ? { dept: s["dept"] } : {}),
    ...(typeof s["aud"] === "string" ? { aud: s["aud"] } : {}),
    ...(typeof s["from"] === "string" ? { from: s["from"] } : {}),
  }),
  head: () => pageHead("Newsroom", "Official news, alerts, events and campaigns from the city."),
  component: Index,
});

function Index() {
  const city = useCity();
  const { state, t, ready } = useCivic();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (k: keyof Search, v: string) => navigate({ to: ".", search: (prev) => { const n = { ...prev }; if (v) n[k] = v; else delete n[k]; return n; }, replace: true });
  const posts = state.posts
    .filter((p) => p.status === "published" && p.publishedAt)
    .filter((p) => !search.dept || p.department === (search.dept as DepartmentId))
    .filter((p) => !search.aud || p.audiences.includes(search.aud as Audience))
    .filter((p) => !search.from || p.publishedAt! >= search.from)
    .sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));
  const upcoming = [...state.events].sort((a, b) => a.start.localeCompare(b.start)).slice(0, 3);
  const sel = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section aria-labelledby="hero-title" className="grid gap-8 border-b pb-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent-foreground">{city.cityName}</p>
          <h1 id="hero-title" className="mt-2 text-4xl font-extrabold text-foreground sm:text-5xl">{t("home.title")} {city.shortName}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t("home.lead")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/$city/subscribe" params={{ city: city.slug }} className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90"><Megaphone className="size-4" aria-hidden />{t("nav.subscribe")}</Link>
            <Link to="/$city/calendar" params={{ city: city.slug }} className="inline-flex h-11 items-center gap-2 rounded-md border bg-card px-5 font-semibold hover:bg-muted"><CalendarDays className="size-4" aria-hidden />{t("nav.calendar")}</Link>
            <a href={`/${city.slug}/rss.xml`} className="inline-flex h-11 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground underline"><Rss className="size-4" aria-hidden />RSS</a>
          </div>
        </div>
        <section aria-labelledby="up-title" className="rounded-lg border bg-card p-5">
          <h2 id="up-title" className="font-bold">Coming up</h2>
          <ul className="mt-3 divide-y">
            {upcoming.map((e) => (
              <li key={e.id} className="py-3">
                <p className="text-xs font-semibold text-accent-foreground">{fmtDate(e.start, { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="font-medium">{e.campaignSlug ? <Link to="/$city/campaigns/$slug" params={{ city: city.slug, slug: e.campaignSlug }} className="hover:underline">{e.title}</Link> : e.title}</p>
              </li>
            ))}
          </ul>
        </section>
      </section>

      <section aria-labelledby="campaigns-title" className="py-10">
        <h2 id="campaigns-title" className="text-2xl font-bold">Featured campaigns</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {state.campaigns.map((c, i) => (
            <Link key={c.slug} to="/$city/campaigns/$slug" params={{ city: city.slug, slug: c.slug }} className="group grid overflow-hidden rounded-lg border bg-card sm:grid-cols-[180px_minmax(0,1fr)]">
              <img src={c.heroImage} alt="" className="h-40 w-full object-cover sm:h-full" loading={i === 0 ? "eager" : "lazy"} />
              <span className="p-5"><span className="block text-lg font-bold group-hover:underline">{c.title}</span><span className="mt-1 block text-sm text-muted-foreground">{c.tagline}</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="news-title">
        <h2 id="news-title" className="text-2xl font-bold">{t("nav.news")}</h2>
        <form role="search" aria-label="Filter news" className="mt-4 grid gap-3 rounded-lg border bg-surface p-4 sm:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
          <div><label htmlFor="f-dept" className="mb-1 block text-sm font-medium">{t("filter.department")}</label>
            <select id="f-dept" className={sel} value={search.dept ?? ""} onChange={(e) => set("dept", e.target.value)}>
              <option value="">{t("filter.all")}</option>
              {city.activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <div><label htmlFor="f-aud" className="mb-1 block text-sm font-medium">{t("filter.audience")}</label>
            <select id="f-aud" className={sel} value={search.aud ?? ""} onChange={(e) => set("aud", e.target.value)}>
              <option value="">{t("filter.all")}</option>
              {(["residents", "businesses", "visitors"] as const).map((a) => <option key={a} value={a}>{t(`aud.${a}`)}</option>)}
            </select></div>
          <div><label htmlFor="f-from" className="mb-1 block text-sm font-medium">{t("filter.from")}</label>
            <input id="f-from" type="date" className={sel} value={search.from ?? ""} onChange={(e) => set("from", e.target.value)} /></div>
          <div className="flex items-end"><Link to="/$city" params={{ city: city.slug }} search={{}} className="inline-flex h-11 items-center px-2 text-sm underline">{t("filter.clear")}</Link></div>
        </form>
        <p className="sr-only" aria-live="polite">{posts.length} results</p>
        {!ready ? <p className="mt-8 text-muted-foreground" role="status">Loading news…</p> : posts.length === 0 ? <p className="mt-8 text-muted-foreground">{t("news.empty")}</p> : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p, i) => <PostCard key={p.id} post={p} priority={i < 3} />)}</div>
        )}
      </section>
    </div>
  );
}
