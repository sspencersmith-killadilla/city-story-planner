import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CommonWireLogo } from "@/components/civic/CommonWireLogo";
import { StaffSignIn } from "@/components/civic/StaffSignIn";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => pageHead("Staff console", "CommonWire staff console", true),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Dashboard" }, { to: "/admin/plans", label: "Marketing plans" }, { to: "/admin/composer", label: "Composer" },
  { to: "/admin/crisis", label: "Crisis & alerts" }, { to: "/admin/media", label: "Media relations" }, { to: "/admin/assets", label: "Brand assets" },
  { to: "/admin/records", label: "Records & audit" },
] as const;

function AdminLayout() {
  const { ready, signedIn, isStaff, user } = useCivic();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  if (!ready) return <p className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground" role="status">Loading…</p>;
  if (!signedIn) return <StaffSignIn />;
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/admin", replace: true });
  };
  if (!isStaff) return (
    <div className="mx-auto max-w-md px-4 py-16"><h1 className="text-2xl font-bold">No staff role yet</h1><p className="mt-2 text-muted-foreground">Ask a Publisher to give your account a role.</p><Button className="mt-4" variant="outline" onClick={signOut}>Sign out</Button></div>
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
              <li key={t.to}><Link to={t.to} activeOptions={{ exact: t.to === "/admin" }} className="inline-flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground">{t.label}</Link></li>
            ))}</ul>
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8"><Outlet /></div>
    </div>
  );
}
