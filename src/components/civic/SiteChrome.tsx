import { Link } from "@tanstack/react-router";
import { AlertTriangle, Info, Siren, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useCity } from "@/lib/city-context";
import { CommonWireLogo } from "./CommonWireLogo";
import { useCivic } from "@/lib/store";
import type { Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

const sevStyle: Record<Severity, string> = {
  info: "bg-info text-info-foreground",
  advisory: "bg-advisory text-advisory-foreground",
  emergency: "bg-emergency text-emergency-foreground",
};
const sevIcon = { info: Info, advisory: AlertTriangle, emergency: Siren };

export function AlertBanner() {
  const city = useCity();
  const { state, t } = useCivic();
  const [now, setNow] = useState<number | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => setNow(Date.now()), []);
  const active = state.alerts
    .filter((a) => (now ?? 0) === 0 || new Date(a.expiresAt).getTime() > now!)
    .filter((a) => !hidden.includes(a.id))
    .sort((a, b) => (a.severity === "emergency" ? -1 : b.severity === "emergency" ? 1 : 0));
  if (active.length === 0) return null;
  return (
    <div className="no-print">
      {active.map((a) => {
        const Icon = sevIcon[a.severity];
        return (
          <div key={a.id} role={a.severity === "emergency" ? "alert" : "status"} className={cn("border-b border-foreground/10", sevStyle[a.severity])}>
            <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 sm:flex sm:items-center">
              <div className="flex min-w-0 items-start gap-3 sm:flex-1 sm:items-center">
                <Icon className="mt-0.5 size-5 shrink-0 sm:mt-0" aria-hidden />
                <p className="min-w-0 text-sm">
                  <span className="mr-2 rounded-sm bg-background/90 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-foreground">{t(`alert.${a.severity}`)}</span>
                  <strong className="font-semibold">{a.title}.</strong> {a.message}{" "}
                  <span className="whitespace-nowrap opacity-90">
                    {t("alert.expires")} {new Date(a.expiresAt).toLocaleString("en-US", { timeZone: city.timezone, dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </p>
              </div>
              {a.severity !== "emergency" && (
                <button onClick={() => setHidden((h) => [...h, a.id])} className="inline-flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-background/20" aria-label={t("alert.dismiss")}>
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SiteHeader() {
  const city = useCity();
  const { state, update, t } = useCivic();
  const links = [
    { to: "/$city", params: { city: city.slug }, label: t("nav.news") },
    { to: "/$city/calendar", params: { city: city.slug }, label: t("nav.calendar") },
    { to: "/$city/subscribe", params: { city: city.slug }, label: t("nav.subscribe") },
    { to: "/$city/archive", params: { city: city.slug }, label: t("nav.archive") },
  ] as const;
  return (
    <header className="no-print border-b bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/$city" params={{ city: city.slug }} className="flex items-center gap-3 rounded-md">
          <img src={city.sealUrl} alt="" width={40} height={40} className="size-10" />
          <span className="leading-tight">
            <span className="block font-heading text-lg font-bold text-foreground">{city.cityName}</span>
            <span className="block text-xs text-muted-foreground">Newsroom & Community Hub</span>
          </span>
        </Link>
        <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
          <ul className="flex flex-wrap gap-1">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} params={l.params} activeOptions={{ exact: l.to === "/$city" }} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="lang" className="sr-only">{t("lang.label")}</label>
          <select id="lang" value={state.lang} onChange={(e) => update((s) => ({ ...s, lang: e.target.value as "en" | "es" }))} className="h-11 rounded-md border border-input bg-background px-2 text-sm">
            {city.languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <Link to="/$city/admin" params={{ city: city.slug }} className="inline-flex h-11 items-center rounded-md border px-3 text-sm font-medium hover:bg-muted">{t("nav.staff")}</Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const city = useCity();
  return (
    <footer className="no-print mt-16 border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-muted-foreground sm:grid-cols-3">
        <div>
          <p className="font-heading font-semibold text-foreground">{city.cityName}</p>
          <p>{city.contact.address}</p>
          <p>{city.contact.phone} · <a className="underline" href={`mailto:${city.contact.email}`}>{city.contact.email}</a></p>
        </div>
        <ul className="space-y-1">
          <li><Link className="underline" to="/$city/archive" params={{ city: city.slug }}>Public communications archive</Link></li>
          <li><Link className="underline" to="/$city/subscribe" params={{ city: city.slug }}>Subscription center</Link></li>
          <li><Link className="underline" to="/security">Security & accessibility</Link></li>
          <li><Link className="underline" to="/$city/admin" params={{ city: city.slug }}>Staff sign-in</Link></li>
          <li><a className="underline" href={`/${city.slug}/feed.json`}>JSON feed</a> · <a className="underline" href={`/${city.slug}/rss.xml`}>RSS</a></li>
        </ul>
        <div><CommonWireLogo /><p className="mt-2">Powered by CommonWire, free and open-source (MIT) municipal communications software. Built to meet WCAG 2.1 AA.</p></div>
      </div>
    </footer>
  );
}
