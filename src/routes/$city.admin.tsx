import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useCity } from "@/lib/city-context";
import { useQueryClient } from "@tanstack/react-query";
import { CommonWireLogo } from "@/components/civic/CommonWireLogo";
import { StaffSignIn } from "@/components/civic/StaffSignIn";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/admin")({
  head: () => pageHead("Staff console", "CommonWire staff console", true),
  component: AdminLayout,
});

const tabs = [
  { to: "/$city/admin", label: "Dashboard" }, { to: "/$city/admin/plans", label: "Marketing plans" }, { to: "/$city/admin/composer", label: "Composer" },
  { to: "/$city/admin/crisis", label: "Crisis & alerts" }, { to: "/$city/admin/media", label: "Media relations" }, { to: "/$city/admin/assets", label: "Brand assets" },
  { to: "/$city/admin/records", label: "Records & audit" }, { to: "/$city/admin/settings", label: "Settings" },
] as const;

function AdminLayout() {
  const city = useCity();
  const { ready, signedIn, isStaff, user, email } = useCivic();
  const isDemo = !!email?.endsWith("@demo.commonwire.org");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  if (!ready) return <p className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground" role="status">Loading…</p>;
  if (!signedIn) return <StaffSignIn redirectPath={`/${city.slug}/admin`} title={`${city.cityName} staff sign-in`} />;
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/$city/admin", params: { city: city.slug }, replace: true });
  };
  if (!isStaff) return (
    <div className="mx-auto max-w-md px-4 py-16"><h1 className="text-2xl font-bold">No staff role yet</h1><p className="mt-2 text-muted-foreground">Your account isn&apos;t on {city.cityName}&apos;s staff yet. Ask one of the city&apos;s Publishers to add your email under Settings → Staff.</p><Button className="mt-4" variant="outline" onClick={signOut}>Sign out</Button></div>
  );
  const roleLabel = { drafter: "Department Drafter", reviewer: "PIO Reviewer", publisher: "Publisher" }[user.role];
  return (
    <div className="bg-surface">
      <div className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto flex items-center gap-3"><CommonWireLogo /><span className="text-muted-foreground" aria-hidden>·</span><span className="font-heading text-lg font-bold">Staff console</span></p>
            <p className="text-sm text-muted-foreground">{user.name} · <strong className="text-foreground">{roleLabel}</strong></p>
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </div>
          <nav aria-label="Staff sections" className="mt-3 -mb-3 overflow-x-auto">
            <ul className="flex gap-1">{tabs.map((t) => (
              <li key={t.to}><Link to={t.to} params={{ city: city.slug }} activeOptions={{ exact: t.to === "/$city/admin" }} className="inline-flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground">{t.label}</Link></li>
            ))}</ul>
          </nav>
        </div>
      </div>
      {isDemo && (
        <div className="border-b border-amber-300 bg-amber-50 text-amber-950">
          <p className="mx-auto max-w-7xl px-4 py-2 text-sm">Demo account · shared sandbox, nothing is emailed or texted, settings are locked. <Link to="/demo" className="font-semibold underline">Switch role or follow the guided tour</Link></p>
        </div>
      )}
      <div className="mx-auto max-w-7xl px-4 py-8"><Outlet /></div>
    </div>
  );
}
