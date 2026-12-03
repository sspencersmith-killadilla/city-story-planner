import { deptName } from "@/city.config";
import { useCityOrDefault } from "@/lib/city-context";
import { fmtDate } from "./PostCard";
import type { MarketingPlan } from "@/lib/types";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const templateLabel = { annual: "Annual communications plan", crisis: "Crisis communications plan", bond: "Bond / budget campaign plan", campaign: "Campaign plan" } as const;

export function PlanView({ plan }: { plan: MarketingPlan }) {
  const city = useCityOrDefault();
  const spent = plan.tactics.reduce((n, t) => n + t.cost, 0);
  const H = ({ id, children }: { id: string; children: string }) => <h2 id={id} className="text-xl font-bold">{children}</h2>;
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-accent-foreground">{deptName(city, plan.department)} · {templateLabel[plan.template]}</p>
        <h1 className="mt-1 text-3xl font-extrabold">{plan.title}</h1>
        {plan.summary && <p className="mt-2 text-lg text-muted-foreground">{plan.summary}</p>}
        <p className="mt-1 text-sm text-muted-foreground">Last updated {fmtDate(plan.updatedAt)}</p>
      </header>
      <section aria-labelledby="g"><H id="g">Goals & objectives</H>
        <ol className="mt-3 space-y-3">{plan.goals.map((g, i) => <li key={i} className="rounded-lg border bg-card p-4"><p className="font-semibold">{g.goal}</p><ul className="mt-1 list-disc pl-5 text-sm">{g.objectives.filter(Boolean).map((o, j) => <li key={j}>{o}</li>)}</ul></li>)}</ol></section>
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="a"><H id="a">Target audiences</H><ul className="mt-3 list-disc pl-5">{plan.audiences.map((a) => <li key={a}>{a}</li>)}</ul></section>
        <section aria-labelledby="k"><H id="k">Key messages</H><ul className="mt-3 list-disc pl-5">{plan.keyMessages.map((a) => <li key={a}>{a}</li>)}</ul></section>
      </div>
      <section aria-labelledby="t"><H id="t">Strategies & tactics</H>
        <div className="mt-3 overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label="Tactics table"><table className="w-full text-sm"><caption className="sr-only">Tactics</caption>
          <thead className="bg-surface text-left"><tr><th scope="col" className="p-3">Channel</th><th scope="col" className="p-3">Tactic</th><th scope="col" className="p-3">Owner</th><th scope="col" className="p-3">Due</th><th scope="col" className="p-3 text-right">Cost</th></tr></thead>
          <tbody>{plan.tactics.map((t) => <tr key={t.id} className="border-t"><td className="p-3 font-medium">{t.channel}</td><td className="p-3">{t.description}{t.campaignSlug && <span className="ml-2 rounded-sm bg-accent px-1.5 text-xs text-accent-foreground">linked campaign</span>}</td><td className="p-3">{t.owner}</td><td className="p-3 whitespace-nowrap">{t.due}</td><td className="p-3 text-right">{money(t.cost)}</td></tr>)}</tbody>
          <tfoot className="border-t bg-surface font-semibold"><tr><td colSpan={4} className="p-3">Planned spend of {money(plan.budget)} budget</td><td className="p-3 text-right">{money(spent)}</td></tr></tfoot>
        </table></div></section>
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="tl"><H id="tl">Timeline</H><ol className="mt-3 border-l-2 border-primary pl-4">{plan.timeline.map((m, i) => <li key={i} className="pb-3"><p className="text-xs font-semibold text-accent-foreground">{m.date || "TBD"}</p><p>{m.milestone}</p></li>)}</ol></section>
        <section aria-labelledby="cc"><H id="cc">Content calendar</H><ul className="mt-3 divide-y rounded-lg border">{plan.calendar.map((c, i) => <li key={i} className="grid grid-cols-[100px_minmax(0,1fr)_auto] gap-2 p-3 text-sm"><span className="font-medium">{c.date}</span><span>{c.title}</span><span className="text-muted-foreground">{c.channel}</span></li>)}</ul></section>
      </div>
    </div>
  );
}
