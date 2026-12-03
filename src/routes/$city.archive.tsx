import { createFileRoute } from "@tanstack/react-router";
import { Download, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { fmtDate } from "@/components/civic/PostCard";
import { Button } from "@/components/ui/button";
import { download, toCsv, verifyChain } from "@/lib/civic-logic";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/archive")({
  head: () => pageHead("Public communications archive", "Search every official city communication: posts, edits, alerts and social posts. Export as PDF or CSV."),
  component: ArchivePage,
});

const kinds = { post: "Web post", version: "Edited version", alert: "Alert", social: "Social post", press: "Press release", email: "Email", sms: "Text alert" } as const;

function ArchivePage() {
  const city = useCity();
  const { state } = useCivic();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [dept, setDept] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const broken = useMemo(() => verifyChain(state.archive), [state.archive]);
  const rows = state.archive
    .filter((e) => (!q || `${e.title} ${e.body}`.toLowerCase().includes(q.toLowerCase())) && (!kind || e.kind === kind) && (!dept || e.department === dept) && (!from || e.at >= from) && (!to || e.at <= `${to}T23:59:59`))
    .sort((a, b) => b.seq - a.seq);
  const exportCsv = () => download("oakridge-communications-archive.csv", toCsv(rows.map((e) => ({ record: e.seq, date: e.at, type: kinds[e.kind], department: deptName(city, e.department), title: e.title, body: e.body, author_id: e.authorId, recipients: e.metrics.recipients, opens: e.metrics.opens, clicks: e.metrics.clicks, sha256: e.hash, previous_sha256: e.prevHash }))), "text/csv");
  const sel = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Public communications archive</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">Every post, edit, alert, email, text and social post the {city.cityName} publishes is recorded here automatically. Records cannot be changed: each one is linked to the one before it with a fingerprint (SHA-256), so any tampering is detectable. Subscriber contact details are never included.</p>
      <p role="status" className={`mt-4 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${broken === null ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}`}>
        {broken === null ? <><ShieldCheck className="size-4" aria-hidden />Integrity verified: all {state.archive.length} records are unaltered.</> : <><ShieldAlert className="size-4" aria-hidden />Integrity problem detected at record #{broken}.</>}
      </p>
      <form role="search" aria-label="Search archive" onSubmit={(e) => e.preventDefault()} className="no-print mt-6 grid gap-3 rounded-lg border bg-surface p-4 md:grid-cols-5">
        <div className="md:col-span-2"><label htmlFor="aq" className="mb-1 block text-sm font-medium">Search</label><input id="aq" type="search" value={q} onChange={(e) => setQ(e.target.value)} className={sel} placeholder="e.g. boil water" /></div>
        <div><label htmlFor="ak" className="mb-1 block text-sm font-medium">Type</label><select id="ak" value={kind} onChange={(e) => setKind(e.target.value)} className={sel}><option value="">All</option>{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label htmlFor="ad" className="mb-1 block text-sm font-medium">Department</label><select id="ad" value={dept} onChange={(e) => setDept(e.target.value)} className={sel}><option value="">All</option>{city.activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
        <div className="grid grid-cols-2 gap-2"><div><label htmlFor="af" className="mb-1 block text-sm font-medium">From</label><input id="af" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={sel} /></div><div><label htmlFor="at" className="mb-1 block text-sm font-medium">To</label><input id="at" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={sel} /></div></div>
      </form>
      <div className="no-print mt-4 flex flex-wrap items-center gap-3">
        <p aria-live="polite" className="mr-auto text-sm text-muted-foreground">{rows.length} records</p>
        <Button variant="outline" onClick={exportCsv}><Download aria-hidden />Export CSV</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden />Print / save as PDF</Button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border bg-card" tabIndex={0} role="region" aria-label="Archive records table">
        <table className="w-full text-sm">
          <caption className="sr-only">Archived communications, newest first</caption>
          <thead className="bg-surface text-left"><tr><th scope="col" className="p-3">#</th><th scope="col" className="p-3">Date</th><th scope="col" className="p-3">Type</th><th scope="col" className="p-3">Department</th><th scope="col" className="p-3">Title</th><th scope="col" className="p-3 text-right">Recipients</th><th scope="col" className="p-3">Fingerprint</th></tr></thead>
          <tbody>{rows.map((e) => (
            <tr key={e.seq} className="border-t align-top">
              <td className="p-3 tabular-nums">{e.seq}</td>
              <td className="p-3 whitespace-nowrap"><time dateTime={e.at}>{fmtDate(e.at)}</time></td>
              <td className="p-3">{kinds[e.kind]}{e.legalHold && <span className="ml-1 rounded-sm bg-advisory px-1 text-xs text-advisory-foreground">legal hold</span>}</td>
              <td className="p-3">{deptName(city, e.department)}</td>
              <td className="p-3"><details><summary className="cursor-pointer font-medium">{e.title}</summary><p className="mt-2 whitespace-pre-line text-muted-foreground">{e.body}</p><p className="mt-1 text-xs text-muted-foreground">Author ID {e.authorId} · kept {e.retentionYears} years</p></details></td>
              <td className="p-3 text-right tabular-nums">{e.metrics.recipients.toLocaleString()}</td>
              <td className="p-3 font-mono text-xs" title={e.hash}>{e.hash.slice(0, 12)}…</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
