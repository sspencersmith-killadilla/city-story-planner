import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Copy, Download, History, ImageDown, Plus, TriangleAlert, Zap } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";
import { deptName, type DepartmentId } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { useServerFn } from "@tanstack/react-start";
import { deliverPublishedPost } from "@/lib/city.functions";
import { downloadOgCard, type SocialNet } from "@/components/civic/og-card";
import { localized, Prose } from "@/components/civic/PostCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { canPublish, condenseSms, lintContent, slugify } from "@/lib/civic-logic";
import { newId, useCivic } from "@/lib/store";
import type { Audience, Post, PostStatus } from "@/lib/types";

type Search = { id?: string };
export const Route = createFileRoute("/$city/admin/composer")({
  validateSearch: (s: Record<string, unknown>): Search => (typeof s["id"] === "string" ? { id: s["id"] } : {}),
  component: Composer,
});

const statusLabel: Record<PostStatus, string> = { draft: "Draft", in_review: "In PIO review", approved: "Approved", published: "Published" };

function blankPost(authorId: string, department: DepartmentId): Post {
  return { id: newId("p"), slug: "", title: "Untitled notice", summary: "", body: "", heroImage: "", heroAlt: "", department, audiences: ["residents"], publishedAt: null, updatedAt: new Date().toISOString(), status: "draft", authorId, attachments: [], sms: "", emailSubject: "", social: { x: "", facebook: "", instagram: "", nextdoor: "" }, segments: { neighborhoods: [], topics: [department] }, translations: {}, versions: [] };
}

function Composer() {
  const city = useCity();
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, update, user } = useCivic();
  const post = state.posts.find((p) => p.id === id);

  const newPost = () => { const p = blankPost(user.id, user.department); update((s) => ({ ...s, posts: [p, ...s.posts] })); navigate({ search: { id: p.id } }); };
  if (!post) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-2xl font-extrabold">Campaign composer</h1><p className="text-muted-foreground">Write once. Publish to the web, email, text and social.</p></div><Button onClick={newPost}><Plus aria-hidden />New notice</Button></div>
        <ul className="divide-y rounded-lg border bg-card">{[...state.posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((p) => (
          <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0"><Link to="/$city/admin/composer" params={{ city: city.slug }} search={{ id: p.id }} className="font-semibold hover:underline">{p.title}</Link><p className="text-sm text-muted-foreground">{deptName(city, p.department)}{p.campaignSlug ? ` · campaign: ${p.campaignSlug}` : ""}</p></div>
            <Badge variant={p.status === "published" ? "default" : "secondary"}>{statusLabel[p.status]}</Badge>
          </li>))}</ul>
      </div>
    );
  }
  return <Editor post={post} />;
}

function Editor({ post }: { post: Post }) {
  const city = useCity();
  const { state, update, user, log, archive } = useCivic();
  const issues = useMemo(() => lintContent(post), [post]);
  const ok = canPublish(issues);
  const link = `${city.contact.website.replace("https://", "")}/n/${post.slug || "…"}`;
  const deliverFn = useServerFn(deliverPublishedPost);
  const set = (patch: Partial<Post>) => update((s) => ({ ...s, posts: s.posts.map((p) => (p.id === post.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)) }));
  const autoChannels = () => set({
    sms: condenseSms(post.title, post.summary, link), emailSubject: post.title,
    social: { x: `${post.title}: ${post.summary}`.slice(0, 250) + ` ${link}`, facebook: `${post.title}\n\n${post.summary}\n\nMore: ${link}`, instagram: `${post.summary}\n\nLink in bio. #${city.shortName}`, nextdoor: `${post.title}\n\n${post.summary}\n\nDetails: ${link}` },
  });
  const snapshot = (note: string) => ({ at: new Date().toISOString(), by: user.id, title: post.title, body: post.body, note });
  const transition = (status: PostStatus, note: string) => {
    set({ status, versions: [...post.versions, snapshot(note)] });
    log(note.toLowerCase(), post.title);
    toast.success(note);
  };
  const publish = (fastTrack = false) => {
    if (!ok) { toast.error("Fix the errors in the checklist before publishing."); return; }
    const now = new Date().toISOString();
    const slug = post.slug || slugify(post.title);
    const wasPublished = post.status === "published";
    set({ status: "published", slug, publishedAt: post.publishedAt ?? now, versions: [...post.versions, snapshot(fastTrack ? "Emergency fast-track publish" : wasPublished ? "Published edit" : "Published")], ...(fastTrack ? { fastTrack: true } : {}) });
    const recipients = state.subscribers.filter((s) => s.status === "active" && s.topics.some((t) => post.segments.topics.includes(t)) && (post.segments.neighborhoods.length === 0 || s.zones.some((z) => post.segments.neighborhoods.includes(z))));
    const base = { department: post.department, authorId: user.id, at: now };
    archive({ ...base, id: `ar-${post.id}-${now}`, kind: wasPublished ? "version" : post.isPressRelease ? "press" : "post", title: post.title, body: `${post.summary}\n\n${post.body}`, metrics: { recipients: 0, opens: 0, clicks: 0 } });
    if (!wasPublished) {
      archive({ ...base, id: `ar-${post.id}-email`, kind: "email", title: `Email: ${post.emailSubject || post.title}`, body: post.summary, metrics: { recipients: recipients.filter((r) => r.channel === "email").length, opens: 0, clicks: 0 } });
      archive({ ...base, id: `ar-${post.id}-sms`, kind: "sms", title: `Text: ${post.title}`, body: post.sms, metrics: { recipients: recipients.filter((r) => r.channel === "sms").length, opens: 0, clicks: 0 } });
      archive({ ...base, id: `ar-${post.id}-social`, kind: "social", title: `Social kit: ${post.title}`, body: Object.entries(post.social).map(([k, v]) => `${k}: ${v}`).join("\n"), metrics: { recipients: 0, opens: 0, clicks: 0 }, retentionYears: 2 });
    }
    log(fastTrack ? "EMERGENCY FAST-TRACK published (approval chain bypassed)" : "published", post.title);
    if (!wasPublished) {
      toast.success("Published. Sending to matching subscribers…");
      void (async () => {
        for (let attempt = 0; attempt < 4; attempt++) {
          await new Promise((r) => setTimeout(r, 1500));
          try {
            const r = await deliverFn({ data: { cityId: city.id, postId: post.id } });
            const parts = [`${r.email} emails`, `${r.sms} texts`];
            if (r.failed) parts.push(`${r.failed} failed`);
            if (r.skipped) parts.push(`${r.skipped} skipped (${!r.emailConfigured ? "no email provider" : ""}${!r.emailConfigured && !r.smsConfigured ? ", " : ""}${!r.smsConfigured ? "no text provider" : ""})`);
            toast.success(`Delivered to ${r.matched} matching subscribers: ${parts.join(", ")}.`);
            return;
          } catch { /* post may not be saved yet; retry */ }
        }
        toast.error("Published, but sending to subscribers didn't start. Check Settings → Delivery log.");
      })();
    } else toast.success("Update published. Subscribers aren't re-notified for edits.");
  };

  const role = user.role;
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const es = post.translations.es ?? { title: "", summary: "", body: "", reviewed: false };
  const setEs = (patch: Partial<typeof es>) => set({ translations: { es: { ...es, ...patch, ...(patch.reviewed === undefined && "reviewed" in es ? { reviewed: false } : {}) } } });
  const nets: SocialNet[] = ["x", "facebook", "instagram", "nextdoor"];
  const netLabel = { x: "X / Twitter", facebook: "Facebook", instagram: "Instagram", nextdoor: "Nextdoor" };

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Composer: {post.title}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/$city/admin/composer" params={{ city: city.slug }} search={{}} className="mr-auto text-sm underline">← All notices</Link>
        <Badge variant="secondary">{statusLabel[post.status]}</Badge>
        {role === "drafter" && post.status === "draft" && <Button onClick={() => transition("in_review", "Submitted for review")}>Submit for PIO review</Button>}
        {role === "reviewer" && post.status === "in_review" && <><Button variant="outline" onClick={() => transition("draft", "Returned to drafter")}>Return with changes</Button><Button onClick={() => transition("approved", "Approved by PIO")}>Approve</Button></>}
        {role !== "drafter" && post.status === "draft" && <Button variant="outline" onClick={() => transition("in_review", "Submitted for review")}>Send to review</Button>}
        {role === "publisher" && (post.status === "approved" || post.status === "published") && <Button onClick={() => publish()} disabled={!ok}>{post.status === "published" ? "Publish update" : "Publish everywhere"}</Button>}
        {role === "publisher" && post.status !== "published" && <Button variant="destructive" onClick={() => { if (confirm("Emergency fast-track skips PIO review. This is logged in the audit trail. Continue?")) publish(true); }} disabled={!ok}><Zap aria-hidden />Emergency fast-track</Button>}
      </div>
      <p className="text-sm text-muted-foreground">Workflow: Department Drafter → PIO Reviewer → Publisher. You're acting as <strong>{user.name}</strong>. Switch roles at the top of the page.</p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_280px]">
        <section aria-labelledby="draft-h" className="space-y-4 rounded-lg border bg-card p-5">
          <h2 id="draft-h" className="font-bold">Draft</h2>
          <div><Label htmlFor="c-title">Headline</Label><Input id="c-title" value={post.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><Label htmlFor="c-sum">Summary (one or two sentences)</Label><Textarea id="c-sum" rows={2} value={post.summary} onChange={(e) => set({ summary: e.target.value })} /></div>
          <div><Label htmlFor="c-body">Article body</Label><Textarea id="c-body" rows={10} value={post.body} onChange={(e) => set({ body: e.target.value })} aria-describedby="c-body-help" /><p id="c-body-help" className="mt-1 text-xs text-muted-foreground">Leave a blank line between paragraphs. Links must start with https://.</p></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="c-img">Hero image URL</Label><Input id="c-img" value={post.heroImage} onChange={(e) => set({ heroImage: e.target.value })} list="asset-list" /><datalist id="asset-list">{state.assets.filter((a) => a.kind !== "template").map((a) => <option key={a.id} value={a.url}>{a.name}</option>)}</datalist></div>
            <div><Label htmlFor="c-alt">Image alt text</Label><Input id="c-alt" value={post.heroAlt} onChange={(e) => set({ heroAlt: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="c-dept">Department</Label><select id="c-dept" value={post.department} onChange={(e) => set({ department: e.target.value as DepartmentId })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">{city.activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div><Label htmlFor="c-camp">Campaign</Label><select id="c-camp" value={post.campaignSlug ?? ""} onChange={(e) => { const { campaignSlug: _c, ...rest } = post; update((s) => ({ ...s, posts: s.posts.map((p) => (p.id === post.id ? (e.target.value ? { ...rest, campaignSlug: e.target.value } : rest) : p)) })); }} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"><option value="">None</option>{state.campaigns.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}</select></div>
          </div>
          <fieldset><legend className="text-sm font-medium">Audiences</legend><div className="mt-1 flex flex-wrap gap-3">{(["residents", "businesses", "visitors"] as Audience[]).map((a) => <label key={a} className="flex items-center gap-2 text-sm capitalize"><input type="checkbox" className="size-4" checked={post.audiences.includes(a)} onChange={() => set({ audiences: toggle(post.audiences, a) })} />{a}</label>)}</div></fieldset>
          <div><Label htmlFor="c-att">Attachments (one per line: name | URL)</Label><Textarea id="c-att" rows={2} defaultValue={post.attachments.map((a) => `${a.name} | ${a.url}`).join("\n")} onBlur={(e) => set({ attachments: e.target.value.split("\n").filter((l) => l.includes("|")).map((l) => { const [n, u] = l.split("|"); return { name: (n ?? "").trim(), url: (u ?? "").trim() }; }) })} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={!!post.isPressRelease} onChange={(e) => set({ isPressRelease: e.target.checked })} />Also distribute as a press release</label>
          <Button variant="secondary" onClick={autoChannels}>Generate channel versions from draft</Button>
        </section>

        <section aria-labelledby="prev-h" className="rounded-lg border bg-card p-5">
          <h2 id="prev-h" className="sr-only">Channel previews</h2>
          <Tabs defaultValue="web">
            <TabsList className="flex h-auto flex-wrap"><TabsTrigger value="web">Web & feed</TabsTrigger><TabsTrigger value="sms">SMS</TabsTrigger><TabsTrigger value="email">Email</TabsTrigger><TabsTrigger value="social">Social</TabsTrigger><TabsTrigger value="es">Translation</TabsTrigger><TabsTrigger value="hist">History</TabsTrigger></TabsList>
            <TabsContent value="web" className="mt-4">
              {post.heroImage && <img src={post.heroImage} alt={post.heroAlt} className="aspect-[3/2] w-full rounded-md object-cover" />}
              <p className="mt-3 text-xs font-medium text-accent-foreground">{deptName(city, post.department)}</p>
              <h3 className="text-2xl font-extrabold">{post.title}</h3><p className="mt-1 text-muted-foreground">{post.summary}</p>
              <div className="mt-4"><Prose text={post.body} /></div>
              <p className="mt-4 text-xs text-muted-foreground">Also published to this city's RSS and JSON feeds.</p>
            </TabsContent>
            <TabsContent value="sms" className="mt-4 space-y-2">
              <Label htmlFor="c-sms">Text message</Label>
              <Textarea id="c-sms" rows={4} value={post.sms} onChange={(e) => set({ sms: e.target.value })} aria-describedby="sms-count" />
              <p id="sms-count" className={post.sms.length > 160 ? "text-sm font-semibold text-destructive" : "text-sm text-muted-foreground"}>{post.sms.length}/160 characters{post.sms.length > 160 ? " — too long for one text" : ""}</p>
              <Button variant="outline" size="sm" onClick={() => set({ sms: condenseSms(post.title, post.summary, link) })}>Auto-condense</Button>
              <div className="mx-auto mt-4 max-w-xs rounded-2xl bg-muted p-4"><p className="rounded-xl bg-card p-3 text-sm shadow-xs">{post.sms || "…"} Reply STOP to opt out.</p></div>
            </TabsContent>
            <TabsContent value="email" className="mt-4 space-y-3">
              <div><Label htmlFor="c-subj">Subject line</Label><Input id="c-subj" value={post.emailSubject} onChange={(e) => set({ emailSubject: e.target.value })} /></div>
              <fieldset><legend className="text-sm font-medium">Neighborhoods (none = citywide)</legend><div className="mt-1 flex flex-wrap gap-3">{city.neighborhoods.map((z) => <label key={z} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={post.segments.neighborhoods.includes(z)} onChange={() => set({ segments: { ...post.segments, neighborhoods: toggle(post.segments.neighborhoods, z) } })} />{z}</label>)}</div></fieldset>
              <fieldset><legend className="text-sm font-medium">Topics</legend><div className="mt-1 flex flex-wrap gap-3">{city.activeDepartments.map((d) => <label key={d.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={post.segments.topics.includes(d.id)} onChange={() => set({ segments: { ...post.segments, topics: toggle(post.segments.topics, d.id) } })} />{d.name}</label>)}</div></fieldset>
              <div className="overflow-hidden rounded-md border">
                <div className="flex items-center gap-2 bg-primary p-3 text-primary-foreground"><img src={city.sealUrl} alt="" className="size-6" /><span className="font-semibold">{city.cityName}</span></div>
                <div className="space-y-2 p-4"><p className="font-bold">{post.emailSubject || post.title}</p><p className="text-sm">{post.summary}</p><p><span className="inline-block rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Read the full notice</span></p></div>
                <p className="border-t bg-surface p-3 text-xs text-muted-foreground">{city.cityName} · {city.contact.address}. You subscribed to {post.segments.topics.map((d) => deptName(city, d)).join(", ")} updates. <u>Unsubscribe in one click</u>.</p>
              </div>
            </TabsContent>
            <TabsContent value="social" className="mt-4 space-y-4">
              <p className="text-sm text-muted-foreground">Direct posting needs each platform's API keys (see README). Until then, copy the text and download the image card.</p>
              {nets.map((n) => (
                <div key={n} className="rounded-md border p-3">
                  <Label htmlFor={`s-${n}`}>{netLabel[n]}{n === "x" && <span className="ml-2 text-xs text-muted-foreground">{post.social.x.length}/280</span>}</Label>
                  <Textarea id={`s-${n}`} rows={3} value={post.social[n]} onChange={(e) => set({ social: { ...post.social, [n]: e.target.value } })} />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(post.social[n]); toast.success("Copied"); }}><Copy aria-hidden />Copy text</Button>
                    <Button size="sm" variant="outline" onClick={() => downloadOgCard(n, post.title, deptName(city, post.department), post.heroImage, city)}><ImageDown aria-hidden />Download card</Button>
                  </div>
                </div>))}
            </TabsContent>
            <TabsContent value="es" className="mt-4 space-y-3">
              <p className="text-sm text-muted-foreground">Spanish translation. Residents only see it after a staff member marks it reviewed. Editing it again clears the review.</p>
              <div><Label htmlFor="es-t">Título</Label><Input id="es-t" lang="es" value={es.title} onChange={(e) => setEs({ title: e.target.value })} /></div>
              <div><Label htmlFor="es-s">Resumen</Label><Textarea id="es-s" lang="es" rows={2} value={es.summary} onChange={(e) => setEs({ summary: e.target.value })} /></div>
              <div><Label htmlFor="es-b">Texto</Label><Textarea id="es-b" lang="es" rows={6} value={es.body} onChange={(e) => setEs({ body: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-4" checked={es.reviewed} disabled={!es.title} onChange={(e) => { set({ translations: { es: { ...es, reviewed: e.target.checked, reviewedBy: user.name } } }); log(e.target.checked ? "approved translation (es)" : "unapproved translation (es)", post.title); }} />Human review complete, show to residents</label>
              {es.reviewed && <p className="text-sm text-success">Reviewed by {es.reviewedBy}. Residents choosing Español see: “{localized(post, "es").title}”.</p>}
            </TabsContent>
            <TabsContent value="hist" className="mt-4">
              <ol className="space-y-2">{[...post.versions].reverse().map((v, i) => <li key={i} className="rounded-md border p-3 text-sm"><p className="flex items-center gap-2 font-medium"><History className="size-4" aria-hidden />{v.note}</p><p className="text-muted-foreground">{new Date(v.at).toLocaleString()} · {v.by} · “{v.title}”</p></li>)}</ol>
              {post.versions.length === 0 && <p className="text-sm text-muted-foreground">No versions yet.</p>}
            </TabsContent>
          </Tabs>
        </section>

        <aside aria-labelledby="lint-h" className="h-fit rounded-lg border bg-card p-5 xl:sticky xl:top-4">
          <h2 id="lint-h" className="font-bold">Plain language & accessibility</h2>
          <ul className="mt-3 space-y-3" aria-live="polite">{issues.map((i, n) => (
            <li key={n} className="flex gap-2 text-sm">
              {i.level === "ok" ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Pass" /> : i.level === "warning" ? <TriangleAlert className="size-5 shrink-0 text-advisory-foreground" aria-label="Warning" /> : <AlertCircle className="size-5 shrink-0 text-destructive" aria-label="Error" />}
              <span>{i.message}</span>
            </li>))}</ul>
          <p className={`mt-4 rounded-md p-2 text-sm font-medium ${ok ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}`}>{ok ? "Ready to publish" : "Publishing blocked until errors are fixed"}</p>
          {post.status === "published" && <Link to="/$city/news/$slug" params={{ city: city.slug, slug: post.slug }} className="mt-3 inline-flex items-center gap-1 text-sm underline"><Download className="size-4" aria-hidden />View live post</Link>}
        </aside>
      </div>
    </div>
  );
}
