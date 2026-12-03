import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { PlanView } from "@/components/civic/PlanView";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/share/plan/$token")({
  head: () => pageHead("Shared marketing plan", "Read-only marketing plan shared by city communications staff.", true),
  component: SharedPlan,
});

function SharedPlan() {
  const { token } = Route.useParams();
  const { state } = useCivic();
  const plan = state.plans.find((p) => p.shareToken === token);
  if (!plan) return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">This shared plan link is invalid or was revoked.</h1></div>;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">
        <span>Read-only view shared with council members and department heads.</span>
        <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden />Print / save as PDF</Button>
      </div>
      <PlanView plan={plan} />
    </div>
  );
}
