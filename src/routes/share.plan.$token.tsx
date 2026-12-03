import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { PlanView } from "@/components/civic/PlanView";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { Button } from "@/components/ui/button";
import { getSharedPlan } from "@/lib/civic.functions";
import { pageHead } from "@/lib/head";
import type { MarketingPlan } from "@/lib/types";

export const Route = createFileRoute("/share/plan/$token")({
  loader: ({ params }) => getSharedPlan({ data: { token: params.token } }),
  head: () => pageHead("Shared marketing plan", "Read-only marketing plan shared by city communications staff.", true),
  errorComponent: () => <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">This plan couldn't be loaded.</h1></div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">Plan not found.</h1></div>,
  component: SharedPlan,
});

function SharedPlan() {
  const { planJson } = Route.useLoaderData();
  const plan = planJson ? (JSON.parse(planJson) as MarketingPlan) : null;
  if (!plan) return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">This shared plan link is invalid or was revoked.</h1></div>;
  return (
    <PlatformChrome><div className="mx-auto max-w-5xl px-4 py-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">
        <span>Read-only view shared with council members and department heads.</span>
        <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden />Print / save as PDF</Button>
      </div>
      <PlanView plan={plan} />
    </div></PlatformChrome>
  );
}
