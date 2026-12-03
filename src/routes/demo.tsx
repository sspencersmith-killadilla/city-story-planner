import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { startDemo } from "@/lib/demo.functions";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/demo")({
  head: () => pageHead("Staff demo", "Try CommonWire as a city communications staff member, using the sample City of Oakridge."),
  component: Demo,
});

const roles = [
  { id: "drafter", name: "Department Drafter", who: "Dana, Parks & Rec", text: "Write a notice, build a marketing plan, submit for review." },
  { id: "reviewer", name: "PIO Reviewer", who: "Rory, Communications", text: "Review and approve drafts, check the accessibility report." },
  { id: "publisher", name: "Publisher", who: "Pat, Communications Director", text: "Publish everywhere, run crisis mode, manage records." },
] as const;

const tour = [
  { area: "Dashboard", steps: ["See open rates, top campaigns, subscriber growth by neighborhood and the accessibility score.", "Notice the active road-closure advisory and pending reviews."] },
  { area: "Marketing plans", steps: ["Open “Summer Festival 2026 marketing plan”. Review goals, audiences, key messages, tactics, budget and calendar.", "Select Create share link, then open it in a private window — this is what council members see.", "Select New plan → Crisis communications plan to see a template."] },
  { area: "Composer", steps: ["Select New post. Type a title and a long, complicated sentence — watch the reading-grade check flag it.", "Add a hero image link without alt text — publishing is blocked until you add it.", "Select Auto-fill channels and review the text, email and social previews.", "Choose neighborhood zones and topics to target subscribers.", "As a Drafter, Submit for review. Switch to the Reviewer demo and Approve. Switch to Publisher and Publish everywhere."] },
  { area: "Crisis & alerts", steps: ["Create an Advisory banner that expires in an hour and see it on the public newsroom.", "Start a post from the “Boil water advisory” holding statement.", "Try Emergency fast-track (Publisher) and see it in the audit log.", "Write an after-action report."] },
  { area: "Media relations", steps: ["Browse media contacts, log a press inquiry with a deadline, mark it answered."] },
  { area: "Brand assets", steps: ["Browse logos, photos and templates; add one with alt text."] },
  { area: "Records & audit", steps: ["Confirm the archive fingerprint chain is intact.", "Set a retention period and place a legal hold.", "Open the public archive and export a CSV or PDF."] },
  { area: "Settings", steps: ["See how a city connects its own SendGrid, Amazon SES or Twilio accounts, adds staff and edits its profile. (Locked for demo accounts.)"] },
];

function Demo() {
  const start = useServerFn(startDemo);
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const go = async (role: "drafter" | "reviewer" | "publisher") => {
    setBusy(role);
    try {
      await supabase.auth.signOut();
      const s = await start({ data: { role } });
      const { error } = await supabase.auth.setSession(s);
      if (error) throw error;
      await navigate({ to: "/$city/admin", params: { city: "oakridge" } });
    } catch {
      toast.error("The demo didn't start. Please try again.");
    } finally { setBusy(null); }
  };
  return (
    <PlatformChrome>
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-4xl font-extrabold">Staff demo</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Step into the staff console of the sample <strong className="text-foreground">City of Oakridge</strong>. No account needed. Pick a role — you can switch any time by coming back here.</p>
        <p className="mt-3 max-w-2xl rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">This is a shared sandbox: other visitors can see what you publish. Nothing is emailed or texted, and settings are locked.</p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">{roles.map((r) => (
          <li key={r.id} className="flex flex-col rounded-lg border bg-card p-5">
            <h2 className="text-lg font-bold">{r.name}</h2>
            <p className="text-sm font-medium text-primary">{r.who}</p>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">{r.text}</p>
            <Button className="mt-4 h-11" onClick={() => go(r.id)} disabled={busy !== null}>{busy === r.id ? "Starting…" : `Start as ${r.name}`}</Button>
          </li>
        ))}</ul>
        <section aria-labelledby="tour" className="mt-14">
          <h2 id="tour" className="text-2xl font-bold">Guided tour</h2>
          <p className="mt-1 text-muted-foreground">Follow these steps in order for a complete walkthrough. The <Link to="/docs/manual" className="text-primary underline">user manual</Link> explains each screen in depth.</p>
          <ol className="mt-6 space-y-4">{tour.map((t, i) => (
            <li key={t.area} className="rounded-lg border bg-card p-5">
              <h3 className="font-bold"><span className="mr-2 inline-flex size-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground" aria-hidden>{i + 1}</span>{t.area}</h3>
              <ul className="mt-2 ml-6 list-disc space-y-1 text-sm">{t.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            </li>
          ))}</ol>
          <p className="mt-6 text-sm text-muted-foreground">Want to see the resident side? Visit the <Link to="/$city" params={{ city: "oakridge" }} className="text-primary underline">Oakridge newsroom</Link>, subscribe to alerts, and search the public archive.</p>
        </section>
      </div>
    </PlatformChrome>
  );
}
