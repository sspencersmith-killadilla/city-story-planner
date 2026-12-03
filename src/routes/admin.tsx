import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { signInWithMicrosoft, ssoConfigured } from "@/lib/sso";
import { seed, useCivic } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => pageHead("Staff console", "CivicPulse staff console", true),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Dashboard" }, { to: "/admin/plans", label: "Marketing plans" }, { to: "/admin/composer", label: "Composer" },
  { to: "/admin/crisis", label: "Crisis & alerts" }, { to: "/admin/media", label: "Media relations" }, { to: "/admin/assets", label: "Brand assets" },
  { to: "/admin/records", label: "Records & audit" },
] as const;

function AdminLayout() {
  const { state, update, reset } = useCivic();
  const sso = async () => {
    if (!ssoConfigured()) { toast.info("Microsoft sign-in isn't connected in this demo. See README → Single sign-on."); return; }
    const { error } = await signInWithMicrosoft();
    if (error) toast.error("Microsoft sign-in failed. Check the Entra ID setup.");
  };
  return (
    <div className="bg-surface">
      <div className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto font-heading text-lg font-bold">Staff console</p>
            <label htmlFor="role" className="text-sm text-muted-foreground">Acting as (demo role)</label>
            <select id="role" value={state.currentUserId} onChange={(e) => update((s) => ({ ...s, currentUserId: e.target.value }))} className="h-10 rounded-md border border-input bg-background px-2 text-sm">
              {seed.staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <Button variant="outline" onClick={sso}>Sign in with Microsoft</Button>
            <Button variant="ghost" onClick={() => { reset(); toast.success("Demo data reset"); }}>Reset demo data</Button>
          </div>
          <nav aria-label="Staff sections" className="mt-3 -mb-3 overflow-x-auto">
            <ul className="flex gap-1">{tabs.map((t) => (
              <li key={t.to}><Link to={t.to} activeOptions={{ exact: t.to === "/admin" }} className="inline-flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground">{t.label}</Link></li>
            ))}</ul>
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8"><Outlet /></div>
    </div>
  );
}
