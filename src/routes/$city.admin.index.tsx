import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { canPublish, lintContent } from "@/lib/civic-logic";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/admin/")({ component: Dashboard });

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function Dashboard() {
  const city = useCity();
  const { state, user } = useCivic();
  const sent = state.archive.filter((e) => e.metrics.recipients > 0);
  const tot = sent.reduce((a, e) => ({ r: a.r + e.metrics.recipients, o: a.o + e.metrics.opens, c: a.c + e.metrics.clicks }), { r: 0, o: 0, c: 0 });
  const byDept = city.activeDepartments.map((d) => {
    const es = sent.filter((e) => e.department === d.id);
    const r = es.reduce((n, e) => n + e.metrics.recipients, 0) || 1;
    return { name: d.name, "Open rate %": +((es.reduce((n, e) => n + e.metrics.opens, 0) / r) * 100).toFixed(1), "Click rate %": +((es.reduce((n, e) => n + e.metrics.clicks, 0) / r) * 100).toFixed(1) };
  });
  const active = state.subscribers.filter((s) => s.status === "active");
  const byZone = city.neighborhoods.map((z) => ({ name: z, Subscribers: active.filter((s) => s.zones.includes(z)).length }));
  const published = state.posts.filter((p) => p.status === "published");
  const a11y = published.length ? published.filter((p) => { const i = lintContent(p); return canPublish(i) && !i.some((x) => x.level === "warning"); }).length / published.length : 1;
  const top = [...sent].sort((a, b) => b.metrics.clicks / b.metrics.recipients - a.metrics.clicks / a.metrics.recipients).slice(0, 5);
  const review = state.posts.filter((p) => p.status === "in_review" || p.status === "approved");
  const stat = "rounded-lg border bg-card p-5";
  return (
    <div className="space-y-8">
      <div><h1 className="text-2xl font-extrabold">Welcome, {user.name.split(" (")[0]}</h1><p className="text-muted-foreground">Privacy-first analytics: counted on our own servers, no third-party trackers.</p></div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={stat}><dt className="text-sm text-muted-foreground">Open rate (all sends)</dt><dd className="font-heading text-3xl font-extrabold">{pct(tot.o / tot.r)}</dd></div>
        <div className={stat}><dt className="text-sm text-muted-foreground">Click-through rate</dt><dd className="font-heading text-3xl font-extrabold">{pct(tot.c / tot.r)}</dd></div>
        <div className={stat}><dt className="text-sm text-muted-foreground">Active subscribers</dt><dd className="font-heading text-3xl font-extrabold">{active.length}</dd></div>
        <div className={stat}><dt className="text-sm text-muted-foreground">Accessibility compliance score</dt><dd className="font-heading text-3xl font-extrabold">{Math.round(a11y * 100)}<span className="text-lg">/100</span><span className="block font-sans text-xs font-normal text-muted-foreground">Published posts passing every linter check</span></dd></div>
      </dl>
      {review.length > 0 && <section aria-labelledby="q" className={stat}><h2 id="q" className="font-bold">Waiting in the approval queue</h2><ul className="mt-2 space-y-1">{review.map((p) => <li key={p.id}><Link to="/$city/admin/composer" params={{ city: city.slug }} search={{ id: p.id }} className="text-primary underline">{p.title}</Link> <span className="text-sm text-muted-foreground">· {p.status === "in_review" ? "needs PIO review" : "approved, ready to publish"}</span></li>)}</ul></section>}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="c1" className={stat}><h2 id="c1" className="font-bold">Engagement by department</h2>
          <div className="mt-4 h-72" role="img" aria-label={`Open and click rates by department. ${byDept.map((d) => `${d.name}: ${d["Open rate %"]}% open, ${d["Click rate %"]}% click`).join("; ")}`}>
            <ResponsiveContainer><BarChart data={byDept}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="Open rate %" fill="var(--chart-1)" /><Bar dataKey="Click rate %" fill="var(--chart-2)" /></BarChart></ResponsiveContainer>
          </div></section>
        <section aria-labelledby="c2" className={stat}><h2 id="c2" className="font-bold">Subscribers by neighborhood</h2>
          <div className="mt-4 h-72" role="img" aria-label={byZone.map((z) => `${z.name}: ${z.Subscribers}`).join("; ")}>
            <ResponsiveContainer><BarChart data={byZone}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="Subscribers" fill="var(--chart-1)" /></BarChart></ResponsiveContainer>
          </div></section>
      </div>
      <section aria-labelledby="top" className={stat}><h2 id="top" className="font-bold">Top-performing communications</h2>
        <table className="mt-3 w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th scope="col" className="py-2">Title</th><th scope="col">Department</th><th scope="col" className="text-right">Opens</th><th scope="col" className="text-right">CTR</th></tr></thead>
          <tbody>{top.map((e) => <tr key={e.seq} className="border-t"><td className="py-2">{e.title}</td><td>{deptName(city, e.department)}</td><td className="text-right">{pct(e.metrics.opens / e.metrics.recipients)}</td><td className="text-right">{pct(e.metrics.clicks / e.metrics.recipients)}</td></tr>)}</tbody></table>
      </section>
    </div>
  );
}
