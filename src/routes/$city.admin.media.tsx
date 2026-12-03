import { createFileRoute } from "@tanstack/react-router";
import { Mail, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCity } from "@/lib/city-context";
import { fmtDate } from "@/components/civic/PostCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newId, useCivic } from "@/lib/store";
import type { PressInquiry } from "@/lib/types";

export const Route = createFileRoute("/$city/admin/media")({ component: Media });

function Media() {
  const city = useCity();
  const { state, update, user, log, archive } = useCivic();
  const [c, setC] = useState({ name: "", outlet: "", email: "", phone: "", beat: "" });
  const [iq, setIq] = useState({ reporter: "", outlet: "", topic: "", deadline: "" });
  const releases = state.posts.filter((p) => p.status === "published" && p.isPressRelease);
  const distribute = (pid: string) => {
    const p = state.posts.find((x) => x.id === pid)!;
    const bcc = state.media.map((m) => m.email).join(",");
    const body = `FOR IMMEDIATE RELEASE\n\n${p.title}\n\n${p.summary}\n\n${p.body}\n\n###\nMedia contact: ${city.contact.email} | ${city.contact.phone}`;
    window.location.href = `mailto:?bcc=${encodeURIComponent(bcc)}&subject=${encodeURIComponent(`Press release: ${p.title}`)}&body=${encodeURIComponent(body)}`;
    archive({ id: newId("ar"), kind: "press", title: `Press release distributed: ${p.title}`, body, department: p.department, authorId: user.id, at: new Date().toISOString(), metrics: { recipients: state.media.length, opens: 0, clicks: 0 } });
    log("distributed press release", p.title);
  };
  const setStatus = (id: string, status: PressInquiry["status"]) => update((s) => ({ ...s, inquiries: s.inquiries.map((i) => (i.id === id ? { ...i, status } : i)) }));
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold">Media relations</h1>
      <section aria-labelledby="inq" className="rounded-lg border bg-card p-5">
        <h2 id="inq" className="font-bold">Press inquiry tracker</h2>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Press inquiries table"><table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th scope="col" className="py-2">Reporter</th><th scope="col">Topic</th><th scope="col">Deadline</th><th scope="col">Assignee</th><th scope="col">Status</th></tr></thead>
          <tbody>{[...state.inquiries].sort((a, b) => a.deadline.localeCompare(b.deadline)).map((i) => (
            <tr key={i.id} className="border-t"><td className="py-2">{i.reporter}<br /><span className="text-muted-foreground">{i.outlet}</span></td><td>{i.topic}</td><td className="whitespace-nowrap">{fmtDate(i.deadline, { dateStyle: "medium", timeStyle: "short" })}</td><td>{i.assignee}</td>
              <td><select aria-label={`Status for ${i.topic}`} value={i.status} onChange={(e) => setStatus(i.id, e.target.value as PressInquiry["status"])} className="h-9 rounded-md border border-input bg-background px-2"><option value="new">New</option><option value="in_progress">In progress</option><option value="responded">Responded</option></select></td></tr>))}</tbody></table></div>
        <form className="mt-4 grid gap-2 md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); if (!iq.reporter || !iq.topic) { toast.error("Reporter and topic are required."); return; } update((s) => ({ ...s, inquiries: [...s.inquiries, { id: newId("i"), ...iq, deadline: iq.deadline ? new Date(iq.deadline).toISOString() : new Date().toISOString(), status: "new", assignee: user.name.split(" (")[0] ?? "", receivedAt: new Date().toISOString() }] })); setIq({ reporter: "", outlet: "", topic: "", deadline: "" }); }}>
          <Input aria-label="Reporter" placeholder="Reporter" value={iq.reporter} onChange={(e) => setIq({ ...iq, reporter: e.target.value })} />
          <Input aria-label="Outlet" placeholder="Outlet" value={iq.outlet} onChange={(e) => setIq({ ...iq, outlet: e.target.value })} />
          <Input aria-label="Topic" placeholder="Topic" value={iq.topic} onChange={(e) => setIq({ ...iq, topic: e.target.value })} />
          <Input aria-label="Deadline" type="datetime-local" value={iq.deadline} onChange={(e) => setIq({ ...iq, deadline: e.target.value })} />
          <Button type="submit"><Plus aria-hidden />Log inquiry</Button>
        </form>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="pr" className="rounded-lg border bg-card p-5">
          <h2 id="pr" className="font-bold">Press release distribution</h2>
          <p className="text-sm text-muted-foreground">Mark a notice as a press release in the composer. Distribution opens your email client with all media contacts in BCC and records it in the archive.</p>
          <ul className="mt-3 divide-y">{releases.map((p) => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm"><span>{p.title}</span><Button size="sm" onClick={() => distribute(p.id)}><Mail aria-hidden />Distribute</Button></li>)}</ul>
        </section>
        <section aria-labelledby="mc" className="rounded-lg border bg-card p-5">
          <h2 id="mc" className="font-bold">Media contacts</h2>
          <ul className="mt-3 divide-y">{state.media.map((m) => <li key={m.id} className="py-2 text-sm"><strong>{m.name}</strong>, {m.outlet} · {m.beat}<br /><a className="text-primary underline" href={`mailto:${m.email}`}>{m.email}</a> · {m.phone}</li>)}</ul>
          <form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!c.name || !c.email) { toast.error("Name and email are required."); return; } update((s) => ({ ...s, media: [...s.media, { id: newId("m"), ...c }] })); setC({ name: "", outlet: "", email: "", phone: "", beat: "" }); }}>
            {(["name", "outlet", "email", "phone", "beat"] as const).map((k) => <div key={k}><Label htmlFor={`mc-${k}`} className="capitalize">{k}</Label><Input id={`mc-${k}`} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></div>)}
            <div className="flex items-end"><Button type="submit"><Plus aria-hidden />Add contact</Button></div>
          </form>
        </section>
      </div>
    </div>
  );
}
