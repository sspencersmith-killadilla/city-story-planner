import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Siren } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCity } from "@/lib/city-context";
import { fmtDate } from "@/components/civic/PostCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { condenseSms, download } from "@/lib/civic-logic";
import { newId, useCivic } from "@/lib/store";
import type { Severity } from "@/lib/types";

export const Route = createFileRoute("/$city/admin/crisis")({ component: Crisis });

function Crisis() {
  const city = useCity();
  const { state, update, user, log, archive } = useCivic();
  const navigate = useNavigate();
  const [sev, setSev] = useState<Severity>("advisory");
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState("");
  const [hours, setHours] = useState(24);
  const [aar, setAar] = useState({ incident: "", timeline: "", whatWorked: "", improve: "" });

  const postAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !msg.trim()) { toast.error("Add a title and message."); return; }
    const now = new Date();
    update((s) => ({ ...s, alerts: [{ id: newId("a"), severity: sev, title, message: msg, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + hours * 3600_000).toISOString() }, ...s.alerts] }));
    archive({ id: newId("ar"), kind: "alert", title: `${sev.toUpperCase()}: ${title}`, body: msg, department: "communications", authorId: user.id, at: now.toISOString(), metrics: { recipients: state.subscribers.filter((x) => x.status === "active").length, opens: 0, clicks: 0 } });
    log(`posted ${sev} banner`, title);
    setTitle(""); setMsg(""); toast.success("Banner is live on the public site");
  };
  const startFromTemplate = (hid: string) => {
    const h = state.holding.find((x) => x.id === hid)!;
    const id = newId("p");
    update((s) => ({ ...s, posts: [{ id, slug: "", title: h.title, summary: h.body, body: h.body, heroImage: "", heroAlt: "", department: "communications", audiences: ["residents", "businesses", "visitors"], publishedAt: null, updatedAt: new Date().toISOString(), status: "draft", authorId: user.id, attachments: [], sms: condenseSms(h.title, h.body, ""), emailSubject: h.title, social: { x: h.body.slice(0, 270), facebook: h.body, instagram: h.body, nextdoor: h.body }, segments: { neighborhoods: [], topics: city.activeDepartments.map((d) => d.id) }, translations: {}, versions: [] }, ...s.posts] }));
    log("started from holding statement", h.title);
    navigate({ to: "/$city/admin/composer", params: { city: city.slug }, search: { id } });
  };
  const sel = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 rounded-lg bg-emergency p-4 text-emergency-foreground"><Siren className="size-6 shrink-0" aria-hidden /><div><h1 className="text-2xl font-extrabold">Crisis mode</h1><p className="text-sm">Post a site-wide banner, start from a pre-approved statement, and fast-track publishing. Every action is logged.</p></div></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="ban" className="rounded-lg border bg-card p-5">
          <h2 id="ban" className="font-bold">Emergency & service alert banner</h2>
          <form onSubmit={postAlert} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="sev">Severity</Label><select id="sev" value={sev} onChange={(e) => setSev(e.target.value as Severity)} className={sel}><option value="info">Info</option><option value="advisory">Advisory</option><option value="emergency">Emergency</option></select></div>
              <div><Label htmlFor="hrs">Expires after (hours)</Label><Input id="hrs" type="number" min={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} /></div>
            </div>
            <div><Label htmlFor="at">Title</Label><Input id="at" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Boil water advisory: Northgate" /></div>
            <div><Label htmlFor="am">Message</Label><Textarea id="am" rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
            <Button type="submit">Post banner</Button>
          </form>
          <h3 className="mt-6 text-sm font-semibold">Current banners</h3>
          <ul className="mt-2 divide-y">{state.alerts.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
              <span className="min-w-0"><strong className="uppercase">{a.severity}</strong> · {a.title}<br /><span className="text-muted-foreground">until {fmtDate(a.expiresAt, { dateStyle: "medium", timeStyle: "short" })}</span></span>
              <Button size="sm" variant="outline" onClick={() => { update((s) => ({ ...s, alerts: s.alerts.map((x) => (x.id === a.id ? { ...x, expiresAt: new Date().toISOString() } : x)) })); log("expired banner", a.title); }}>End now</Button>
            </li>))}</ul>
        </section>
        <section aria-labelledby="hold" className="rounded-lg border bg-card p-5">
          <h2 id="hold" className="font-bold">Pre-approved holding statements</h2>
          <ul className="mt-3 space-y-3">{state.holding.map((h) => (
            <li key={h.id} className="rounded-md border p-3"><p className="font-semibold">{h.title}</p><p className="text-xs text-muted-foreground">{h.scenario} · approved by {h.approvedBy}</p><p className="mt-2 text-sm">{h.body}</p>
              <Button size="sm" className="mt-2" onClick={() => startFromTemplate(h.id)}>Use this statement</Button></li>))}</ul>
          <p className="mt-3 text-xs text-muted-foreground">Opens in the composer. Publishers can use “Emergency fast-track” there to skip PIO review; the bypass is recorded in the audit log.</p>
        </section>
      </div>
      <section aria-labelledby="aar" className="rounded-lg border bg-card p-5">
        <h2 id="aar" className="font-bold">After-action report</h2>
        <form className="mt-3 grid gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!aar.incident) { toast.error("Name the incident."); return; } update((s) => ({ ...s, afterActions: [{ id: newId("aar"), createdAt: new Date().toISOString(), ...aar }, ...s.afterActions] })); log("filed after-action report", aar.incident); setAar({ incident: "", timeline: "", whatWorked: "", improve: "" }); toast.success("Report saved"); }}>
          <div className="md:col-span-2"><Label htmlFor="ai">Incident</Label><Input id="ai" value={aar.incident} onChange={(e) => setAar({ ...aar, incident: e.target.value })} /></div>
          <div><Label htmlFor="atl">Communications timeline</Label><Textarea id="atl" rows={3} value={aar.timeline} onChange={(e) => setAar({ ...aar, timeline: e.target.value })} /></div>
          <div><Label htmlFor="aw">What worked</Label><Textarea id="aw" rows={3} value={aar.whatWorked} onChange={(e) => setAar({ ...aar, whatWorked: e.target.value })} /></div>
          <div className="md:col-span-2"><Label htmlFor="aim">What to improve</Label><Textarea id="aim" rows={3} value={aar.improve} onChange={(e) => setAar({ ...aar, improve: e.target.value })} /></div>
          <div className="flex gap-2"><Button type="submit">Save report</Button>
            <Button type="button" variant="outline" onClick={() => {
              const fast = state.audit.filter((a) => /fast-track|banner/i.test(a.action));
              download("after-action-log.txt", `Auto-generated incident communications log\n\n${fast.map((a) => `${a.at}  ${a.actor}  ${a.action}  ${a.target}`).join("\n")}`, "text/plain");
            }}>Download incident log</Button></div>
        </form>
        {state.afterActions.length > 0 && <ul className="mt-4 divide-y">{state.afterActions.map((r) => <li key={r.id} className="py-2 text-sm"><strong>{r.incident}</strong> · {fmtDate(r.createdAt)}<details><summary className="cursor-pointer text-primary">View</summary><p className="whitespace-pre-line">Timeline: {r.timeline}{"\n"}Worked: {r.whatWorked}{"\n"}Improve: {r.improve}</p></details></li>)}</ul>}
      </section>
    </div>
  );
}
