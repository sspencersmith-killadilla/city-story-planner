import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Copy, Download, Eye, Plus, Printer, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCity } from "@/lib/city-context";
import { PlanView } from "@/components/civic/PlanView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { condenseSms, download, slugify, toCsv } from "@/lib/civic-logic";
import { newId, useCivic } from "@/lib/store";
import type { MarketingPlan } from "@/lib/types";

export const Route = createFileRoute("/$city/admin/plans/$id")({ component: PlanEditor });

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function PlanEditor() {
  const city = useCity();
  const { id } = Route.useParams();
  const { state, update, user, log } = useCivic();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(false);
  const plan = state.plans.find((p) => p.id === id);
  if (!plan) return <p>Plan not found. <Link to="/$city/admin/plans" params={{ city: city.slug }} className="underline">All plans</Link></p>;
  const set = (patch: Partial<MarketingPlan>) => update((s) => ({ ...s, plans: s.plans.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)) }));
  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}/share/plan/${plan.shareToken}`;

  const draftFromTactic = (tid: string) => {
    const t = plan.tactics.find((x) => x.id === tid)!;
    const pid = newId("p");
    const title = t.description;
    update((s) => ({ ...s, posts: [{ id: pid, slug: slugify(title), title, summary: "", body: "", heroImage: "", heroAlt: "", department: plan.department, audiences: ["residents"], publishedAt: null, updatedAt: new Date().toISOString(), status: "draft", authorId: user.id, attachments: [], ...(t.campaignSlug ? { campaignSlug: t.campaignSlug } : {}), tacticId: t.id, sms: condenseSms(title, "", ""), emailSubject: title, social: { x: "", facebook: "", instagram: "", nextdoor: "" }, segments: { neighborhoods: [], topics: [plan.department] }, translations: {}, versions: [] }, ...s.posts] }));
    log("drafted from tactic", title);
    navigate({ to: "/$city/admin/composer", params: { city: city.slug }, search: { id: pid } });
  };
  const exportCsv = () => download(`${slugify(plan.title)}-tactics.csv`, toCsv(plan.tactics.map((t) => ({ channel: t.channel, tactic: t.description, owner: t.owner, due: t.due, cost: t.cost, campaign: t.campaignSlug ?? "" }))), "text/csv");

  return (
    <div className="space-y-6">
      {!preview && <h1 className="text-2xl font-extrabold">Edit plan</h1>}
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link to="/$city/admin/plans" params={{ city: city.slug }} className="mr-auto text-sm underline">← All plans</Link>
        <Button variant="outline" onClick={() => setPreview((v) => !v)}><Eye aria-hidden />{preview ? "Edit" : "Preview"}</Button>
        <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(shareUrl); toast.success("Read-only link copied"); log("shared plan link", plan.title); }}><Copy aria-hidden />Copy share link</Button>
        <Button variant="outline" onClick={() => { set({ shareToken: newId("share") }); toast.success("Old link revoked, new link created"); }}>Revoke link</Button>
        <Button variant="outline" onClick={exportCsv}><Download aria-hidden />Tactics CSV</Button>
        <Button variant="outline" onClick={() => download(`${slugify(plan.title)}.json`, JSON.stringify(plan, null, 2), "application/json")}><Download aria-hidden />JSON</Button>
        <Button variant="outline" onClick={() => { setPreview(true); setTimeout(() => window.print(), 50); }}><Printer aria-hidden />PDF</Button>
      </div>
      {preview ? <div className="rounded-lg border bg-card p-6"><PlanView plan={plan} /></div> : (
        <div className="grid gap-6 rounded-lg border bg-card p-6">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px_160px]">
            <div><Label htmlFor="pt">Plan title</Label><Input id="pt" value={plan.title} onChange={(e) => set({ title: e.target.value })} /></div>
            <div><Label htmlFor="pd">Department</Label><select id="pd" value={plan.department} onChange={(e) => set({ department: e.target.value as MarketingPlan["department"] })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">{city.activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div><Label htmlFor="pb">Budget ($)</Label><Input id="pb" type="number" min={0} value={plan.budget} onChange={(e) => set({ budget: Number(e.target.value) })} /></div>
          </div>
          <div><Label htmlFor="ps">Summary</Label><Textarea id="ps" value={plan.summary} onChange={(e) => set({ summary: e.target.value })} /></div>
          <fieldset className="space-y-3"><legend className="font-semibold">Goals & objectives</legend>
            {plan.goals.map((g, i) => (
              <div key={i} className="grid gap-2 rounded-md border p-3 md:grid-cols-2">
                <div><Label htmlFor={`g${i}`}>Goal {i + 1}</Label><Input id={`g${i}`} value={g.goal} onChange={(e) => set({ goals: plan.goals.map((x, j) => (j === i ? { ...x, goal: e.target.value } : x)) })} /></div>
                <div><Label htmlFor={`o${i}`}>Objectives (one per line)</Label><Textarea id={`o${i}`} value={g.objectives.join("\n")} onChange={(e) => set({ goals: plan.goals.map((x, j) => (j === i ? { ...x, objectives: e.target.value.split("\n") } : x)) })} /></div>
              </div>))}
            <Button variant="outline" size="sm" onClick={() => set({ goals: [...plan.goals, { goal: "", objectives: [""] }] })}><Plus aria-hidden />Add goal</Button>
          </fieldset>
          <div className="grid gap-4 md:grid-cols-2">
            <div><Label htmlFor="au">Target audiences (one per line)</Label><Textarea id="au" rows={4} defaultValue={plan.audiences.join("\n")} onBlur={(e) => set({ audiences: lines(e.target.value) })} /></div>
            <div><Label htmlFor="km">Key messages (one per line)</Label><Textarea id="km" rows={4} defaultValue={plan.keyMessages.join("\n")} onBlur={(e) => set({ keyMessages: lines(e.target.value) })} /></div>
          </div>
          <fieldset><legend className="font-semibold">Strategies & tactics</legend>
            <div className="mt-2 space-y-2">{plan.tactics.map((t, i) => {
              const linked = state.posts.filter((p) => p.tacticId === t.id);
              const st = (patch: Partial<typeof t>) => set({ tactics: plan.tactics.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
              return (
                <div key={t.id} className="grid gap-2 rounded-md border p-3 lg:grid-cols-[140px_minmax(0,1fr)_130px_140px_100px_160px_auto]">
                  <Input aria-label="Channel" value={t.channel} onChange={(e) => st({ channel: e.target.value })} />
                  <Input aria-label="Tactic description" value={t.description} onChange={(e) => st({ description: e.target.value })} />
                  <Input aria-label="Owner" value={t.owner} onChange={(e) => st({ owner: e.target.value })} />
                  <Input aria-label="Due date" type="date" value={t.due} onChange={(e) => st({ due: e.target.value })} />
                  <Input aria-label="Cost" type="number" value={t.cost} onChange={(e) => st({ cost: Number(e.target.value) })} />
                  <select aria-label="Linked campaign" value={t.campaignSlug ?? ""} onChange={(e) => { const { campaignSlug: _c, ...rest } = t; st(e.target.value ? { ...rest, campaignSlug: e.target.value } : rest); if (!e.target.value) set({ tactics: plan.tactics.map((x, j) => (j === i ? rest : x)) }); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="">No campaign</option>{state.campaigns.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}</select>
                  <div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => draftFromTactic(t.id)} title="Open a draft in the composer"><Send aria-hidden /><span className="sr-only">Draft in composer for {t.description}</span>{linked.length > 0 && <span>{linked.length}</span>}</Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove tactic ${t.description}`} onClick={() => set({ tactics: plan.tactics.filter((_, j) => j !== i) })}><Trash2 aria-hidden /></Button>
                  </div>
                </div>);
            })}</div>
            <Button className="mt-2" variant="outline" size="sm" onClick={() => set({ tactics: [...plan.tactics, { id: newId("t"), channel: "", description: "", owner: user.name.split(" (")[0] ?? "", due: "", cost: 0 }] })}><Plus aria-hidden />Add tactic</Button>
          </fieldset>
          <div className="grid gap-4 md:grid-cols-2">
            <div><Label htmlFor="tl">Timeline (one per line: YYYY-MM-DD | milestone)</Label><Textarea id="tl" rows={5} defaultValue={plan.timeline.map((m) => `${m.date} | ${m.milestone}`).join("\n")} onBlur={(e) => set({ timeline: lines(e.target.value).map((l) => { const [d, ...m] = l.split("|"); return { date: (d ?? "").trim(), milestone: m.join("|").trim() }; }) })} /></div>
            <div><Label htmlFor="cc">Content calendar (YYYY-MM-DD | title | channel)</Label><Textarea id="cc" rows={5} defaultValue={plan.calendar.map((c) => `${c.date} | ${c.title} | ${c.channel}`).join("\n")} onBlur={(e) => set({ calendar: lines(e.target.value).map((l) => { const [d, t, c] = l.split("|"); return { date: (d ?? "").trim(), title: (t ?? "").trim(), channel: (c ?? "").trim() }; }) })} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
