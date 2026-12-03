import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { fmtDate } from "@/components/civic/PostCard";
import { Button } from "@/components/ui/button";
import { download, isPastRetention, toCsv, verifyChain } from "@/lib/civic-logic";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/admin/records")({ component: Records });

function Records() {
  const city = useCity();
  const { state, update, log, user } = useCivic();
  const broken = verifyChain(state.archive);
  const now = new Date();
  const due = state.archive.filter((e) => isPastRetention(e, now));
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold">Records, retention & audit</h1>
      <section aria-labelledby="int" className="rounded-lg border bg-card p-5">
        <h2 id="int" className="font-bold">Archive integrity</h2>
        <p className={broken === null ? "text-success" : "text-destructive"}>{broken === null ? `Hash chain intact across ${state.archive.length} records.` : `Chain broken at record #${broken}.`}</p>
        <p className="mt-1 text-sm text-muted-foreground">{due.length} records are past their retention period and eligible for disposition review. Records on legal hold are never eligible.</p>
      </section>
      <section aria-labelledby="ret" className="rounded-lg border bg-card p-5">
        <h2 id="ret" className="font-bold">Retention schedules & legal holds</h2>
        <div className="mt-3 max-h-96 overflow-auto"><table className="w-full text-sm"><thead className="sticky top-0 bg-card text-left text-muted-foreground"><tr><th scope="col" className="py-2">#</th><th scope="col">Record</th><th scope="col">Department</th><th scope="col">Retention</th><th scope="col">Legal hold</th></tr></thead>
          <tbody>{[...state.archive].reverse().map((e) => (
            <tr key={e.seq} className="border-t"><td className="py-2">{e.seq}</td><td>{e.title}</td><td>{deptName(city, e.department)}</td>
              <td><select aria-label={`Retention for record ${e.seq}`} value={e.retentionYears} onChange={(ev) => update((s) => ({ ...s, archive: s.archive.map((x) => (x.seq === e.seq ? { ...x, retentionYears: Number(ev.target.value) } : x)) }))} className="h-8 rounded-md border border-input bg-background px-1">{[2, 3, 5, 7, 10, 99].map((y) => <option key={y} value={y}>{y === 99 ? "Permanent" : `${y} years`}</option>)}</select></td>
              <td><input type="checkbox" className="size-4" aria-label={`Legal hold for record ${e.seq}`} checked={e.legalHold} onChange={(ev) => { update((s) => ({ ...s, archive: s.archive.map((x) => (x.seq === e.seq ? { ...x, legalHold: ev.target.checked } : x)) })); log(ev.target.checked ? "placed legal hold" : "released legal hold", `record #${e.seq}`); }} /></td></tr>))}</tbody></table></div>
      </section>
      <section aria-labelledby="cons" className="rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2"><h2 id="cons" className="mr-auto font-bold">Subscriber consent records (staff only)</h2>
          <Button variant="outline" onClick={() => { download("consent-records.csv", toCsv(state.subscribers.map((s) => ({ channel: s.channel, contact: s.contact, status: s.status, consent_at: s.consent.at, confirmed_at: s.consent.confirmedAt ?? "", consent_text: s.consent.text, topics: s.topics.join(" "), zones: s.zones.join(" ") }))), "text/csv"); log("exported consent records", "subscribers"); }}><Download aria-hidden />Export (contains personal data)</Button></div>
        <p className="mt-1 text-sm text-muted-foreground">{state.subscribers.length} records, {state.subscribers.filter((s) => s.status === "pending").length} awaiting double opt-in. Never included in the public archive.</p>
      </section>
      <section aria-labelledby="aud" className="rounded-lg border bg-card p-5">
        <h2 id="aud" className="font-bold">Audit log</h2>
        <ol className="mt-3 divide-y text-sm">{state.audit.map((a) => <li key={a.id} className="py-2"><time className="text-muted-foreground" dateTime={a.at}>{fmtDate(a.at, { dateStyle: "medium", timeStyle: "short" })}</time> · <strong>{a.actor}</strong> {a.action} <em>{a.target}</em></li>)}</ol>
      </section>
    </div>
  );
}
