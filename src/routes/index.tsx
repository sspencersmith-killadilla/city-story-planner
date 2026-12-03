import { createFileRoute, Link } from "@tanstack/react-router";
import { Archive, BellRing, ClipboardList, Megaphone, ShieldCheck, Siren } from "lucide-react";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { listCities } from "@/lib/civic.functions";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  loader: () => listCities(),
  head: () => pageHead("Open-source municipal communications", "Free, open-source platform for city news, alerts, marketing plans and public records."),
  errorComponent: () => <p className="p-8">The city list didn't load. Please refresh.</p>,
  component: Home,
});

const features = [
  { icon: ClipboardList, title: "Marketing plans", text: "Build annual, crisis and bond campaign plans and share read-only links with council." },
  { icon: Megaphone, title: "Create once, publish everywhere", text: "One draft becomes a web article, email, text alert and social kit." },
  { icon: Siren, title: "Crisis mode", text: "Emergency banner, pre-approved holding statements and logged fast-track publishing." },
  { icon: BellRing, title: "Your own email & text accounts", text: "Connect SendGrid, Amazon SES or Twilio. Residents subscribe by topic and neighborhood." },
  { icon: Archive, title: "Public records archive", text: "Every message saved with a tamper-evident fingerprint. Residents search and export." },
  { icon: ShieldCheck, title: "Accessible by default", text: "Built for WCAG 2.1 AA, with a plain-language checker that blocks inaccessible posts." },
];

function Home() {
  const cities = Route.useLoaderData();
  return (
    <PlatformChrome>
      <section className="border-b bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Free · Open source · MIT License</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">Communications software your city owns.</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">CommonWire gives communications teams one place to plan campaigns, publish news and alerts to every channel, and keep a searchable public record — without per-seat licenses.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90">Register your city</Link>
            <Link to="/demo" className="inline-flex h-11 items-center rounded-md border bg-background px-5 font-semibold hover:bg-muted">Try the staff demo</Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="features" className="text-2xl font-bold">What's included</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map((f) => (
          <li key={f.title} className="rounded-lg border bg-card p-5"><f.icon className="size-6 text-primary" aria-hidden /><h3 className="mt-3 font-bold">{f.title}</h3><p className="mt-1 text-sm text-muted-foreground">{f.text}</p></li>
        ))}</ul>
      </section>
      <section aria-labelledby="cities" className="border-t bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 id="cities" className="text-2xl font-bold">Cities on CommonWire</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cities.map((c) => (
            <li key={c.slug}><Link to="/$city" params={{ city: c.slug }} className="flex min-h-16 items-center gap-3 rounded-lg border bg-card p-4 hover:border-primary">
              {c.sealUrl && <img src={c.sealUrl} alt="" width={40} height={40} className="size-10 shrink-0" />}
              <span className="min-w-0"><span className="block truncate font-semibold">{c.name}</span><span className="block text-sm text-muted-foreground">/{c.slug}</span></span>
            </Link></li>
          ))}</ul>
        </div>
      </section>
    </PlatformChrome>
  );
}
