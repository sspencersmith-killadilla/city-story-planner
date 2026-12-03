import { createFileRoute } from "@tanstack/react-router";
import { Download, FileText, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newId, useCivic } from "@/lib/store";
import type { BrandAsset } from "@/lib/types";

export const Route = createFileRoute("/$city/admin/assets")({ component: Assets });

function Assets() {
  const { state, update, log } = useCivic();
  const [filter, setFilter] = useState<"" | BrandAsset["kind"]>("");
  const [a, setA] = useState({ name: "", url: "", alt: "", usage: "", kind: "photo" as BrandAsset["kind"] });
  const list = state.assets.filter((x) => !filter || x.kind === filter);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3"><div className="mr-auto"><h1 className="text-2xl font-extrabold">Brand asset library</h1><p className="text-muted-foreground">Approved logos, photos and templates for all staff.</p></div>
        <div><Label htmlFor="af">Show</Label><select id="af" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="">All</option><option value="logo">Logos</option><option value="photo">Photos</option><option value="template">Templates</option></select></div></div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.map((x) => (
        <li key={x.id} className="overflow-hidden rounded-lg border bg-card">
          <div className="flex aspect-[4/3] items-center justify-center bg-muted">{x.kind === "template" ? <FileText className="size-12 text-muted-foreground" aria-hidden /> : <img src={x.url} alt={x.alt} className={x.kind === "logo" ? "size-24" : "size-full object-cover"} loading="lazy" />}</div>
          <div className="space-y-1 p-4"><p className="font-semibold">{x.name}</p><p className="text-xs text-muted-foreground">{x.usage}</p>
            <a href={x.url} download className="inline-flex items-center gap-1 text-sm text-primary underline"><Download className="size-4" aria-hidden />Download<span className="sr-only"> {x.name}</span></a></div>
        </li>))}</ul>
      <form className="grid gap-3 rounded-lg border bg-card p-5 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (!a.name || !a.url) { toast.error("Name and URL are required."); return; } if (a.kind !== "template" && !a.alt) { toast.error("Images need alt text."); return; } update((s) => ({ ...s, assets: [...s.assets, { id: newId("as"), ...a }] })); log("added brand asset", a.name); setA({ name: "", url: "", alt: "", usage: "", kind: "photo" }); }}>
        <h2 className="font-bold md:col-span-3">Add an asset</h2>
        <div><Label htmlFor="an">Name</Label><Input id="an" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} /></div>
        <div><Label htmlFor="au">File URL</Label><Input id="au" value={a.url} onChange={(e) => setA({ ...a, url: e.target.value })} placeholder="https://…" /></div>
        <div><Label htmlFor="ak">Type</Label><select id="ak" value={a.kind} onChange={(e) => setA({ ...a, kind: e.target.value as BrandAsset["kind"] })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"><option value="photo">Photo</option><option value="logo">Logo</option><option value="template">Template</option></select></div>
        <div><Label htmlFor="aa">Alt text</Label><Input id="aa" value={a.alt} onChange={(e) => setA({ ...a, alt: e.target.value })} /></div>
        <div className="md:col-span-2"><Label htmlFor="ag">Usage guidance</Label><Input id="ag" value={a.usage} onChange={(e) => setA({ ...a, usage: e.target.value })} /></div>
        <Button type="submit" className="w-fit"><Plus aria-hidden />Add asset</Button>
      </form>
    </div>
  );
}
