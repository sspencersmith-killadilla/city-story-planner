import { createFileRoute } from "@tanstack/react-router";
import { EventCard } from "@/components/civic/EventCard";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/calendar")({
  head: () => pageHead("Community calendar", "Upcoming city meetings, events and programs with one-click calendar export."),
  component: CalendarPage,
});

function CalendarPage() {
  const { state, t } = useCivic();
  const events = [...state.events].sort((a, b) => a.start.localeCompare(b.start));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">{t("cal.title")}</h1>
      <p className="mt-2 text-muted-foreground">Add any event to your phone or computer calendar with one click.</p>
      <ul className="mt-8 space-y-4">{events.map((e) => <EventCard key={e.id} e={e} />)}</ul>
    </div>
  );
}
