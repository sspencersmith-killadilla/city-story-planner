import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FilePlus2 } from "lucide-react";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { templateLabel } from "@/components/civic/PlanView";
import { Button } from "@/components/ui/button";
import { newId, seed, useCivic } from "@/lib/store";
import type { PlanTemplate } from "@/lib/types";

export const Route = createFileRoute("/$city/admin/plans/")({ component: Plans });

function Plans() {
  const city = useCity();
  const { state, update, user, log } = useCivic();
  const navigate = useNavigate();
  const create = (template: PlanTemplate) => {
    const id = newId("plan");
    const t = seed.planTemplates[template];
    update((s) => ({ ...s, plans: [{ id, title: `New ${templateLabel[template].toLowerCase()}`, department: user.department, template, shareToken: newId("share"), ...structuredClone(t), tactics: [], budget: 0, calendar: [], updatedAt: new Date().toISOString() }, ...s.plans] }));
    log("created plan", templateLabel[template]);
    navigate({ to: "/$city/admin/plans/$id", params: { city: city.slug, id } });
  };
  return (
    <div className="space-y-8">
      <div><h1 className="text-2xl font-extrabold">Marketing & communications plans</h1><p className="text-muted-foreground">Build a plan, link its tactics to campaigns, and share it read-only with council and department heads.</p></div>
      <section aria-labelledby="tpl"><h2 id="tpl" className="font-bold">Start from a template</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(templateLabel) as PlanTemplate[]).map((k) => (
            <Button key={k} variant="outline" className="h-auto justify-start whitespace-normal bg-card p-4 text-left" onClick={() => create(k)}><FilePlus2 aria-hidden />{templateLabel[k]}</Button>
          ))}
        </div></section>
      <section aria-labelledby="pl"><h2 id="pl" className="font-bold">Plans</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">{state.plans.map((p) => (
          <li key={p.id} className="rounded-lg border bg-card p-5">
            <p className="text-xs font-semibold text-accent-foreground">{deptName(city, p.department)} · {templateLabel[p.template]}</p>
            <h3 className="mt-1 text-lg font-bold"><Link to="/$city/admin/plans/$id" params={{ city: city.slug, id: p.id }} className="hover:underline">{p.title}</Link></h3>
            <p className="mt-1 text-sm text-muted-foreground">{p.tactics.length} tactics · ${p.budget.toLocaleString()} budget</p>
          </li>))}</ul></section>
    </div>
  );
}
