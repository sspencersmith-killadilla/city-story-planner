import { Link } from "@tanstack/react-router";
import { CalendarPlus, ExternalLink, MapPin } from "lucide-react";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { fmtDate } from "@/components/civic/PostCard";
import { download, toIcs } from "@/lib/civic-logic";
import { useCivic } from "@/lib/store";
import type { CivicEvent } from "@/lib/types";

export function EventCard({ e }: { e: CivicEvent }) {
  const city = useCity();
  const { t } = useCivic();
  const d = new Date(e.start);
  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)] gap-4 rounded-lg border bg-card p-5">
      <div className="flex h-18 flex-col items-center justify-center rounded-md bg-secondary py-2 text-secondary-foreground" aria-hidden>
        <span className="text-xs font-semibold uppercase">{d.toLocaleString("en-US", { month: "short", timeZone: city.timezone })}</span>
        <span className="font-heading text-2xl font-extrabold">{d.toLocaleString("en-US", { day: "numeric", timeZone: city.timezone })}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-accent-foreground">{deptName(city, e.department)}</p>
        <h3 className="text-lg font-bold">{e.title}</h3>
        <p className="text-sm text-muted-foreground"><time dateTime={e.start}>{fmtDate(e.start, { dateStyle: "full", timeStyle: "short" })}</time></p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" aria-hidden />{e.location}</p>
        <p className="mt-2 text-sm">{e.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => download(`${e.id}.ics`, toIcs(e, city.cityName), "text/calendar")} className="inline-flex h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted"><CalendarPlus className="size-4" aria-hidden />{t("cal.add")}<span className="sr-only">: {e.title}</span></button>
          {e.rsvpUrl && <a href={e.rsvpUrl} className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">{t("cal.rsvp")}<ExternalLink className="size-4" aria-hidden /><span className="sr-only">for {e.title}</span></a>}
          {e.campaignSlug && <Link to="/$city/campaigns/$slug" params={{ city: city.slug, slug: e.campaignSlug }} className="inline-flex h-11 items-center px-2 text-sm underline">Campaign page</Link>}
        </div>
      </div>
    </li>
  );
}

