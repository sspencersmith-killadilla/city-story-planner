import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { StaffSignIn } from "@/components/civic/StaffSignIn";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { myCities, registerCity } from "@/lib/city.functions";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Register your city", "Set up your city's newsroom, alerts and staff console on CommonWire for free."),
  component: Register,
});

const departments = [
  { id: "parks", name: "Parks & Rec" }, { id: "public-works", name: "Public Works" }, { id: "council", name: "City Council" },
  { id: "public-safety", name: "Police/Fire" }, { id: "economic-dev", name: "Economic Development" }, { id: "communications", name: "Communications" },
] as const;
type Dept = (typeof departments)[number]["id"];
const zones = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu"];
const slugify = (s: string) => s.toLowerCase().replace(/^city of |^town of |^village of /, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

function Register() {
  const [session, setSession] = useState<"loading" | "out" | "in">("loading");
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ? "in" : "out"));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s ? "in" : "out"));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <PlatformChrome>
      {session === "loading" ? <p role="status" className="p-16 text-center">Loading…</p>
        : session === "out" ? <StaffSignIn redirectPath="/register" title="Register your city" intro="First, sign in or create your staff account. You'll become your city's first Publisher." />
        : <RegisterForm />}
    </PlatformChrome>
  );
}

function RegisterForm() {
  const reg = useServerFn(registerCity);
  const mine = useServerFn(myCities);
  const navigate = useNavigate();
  const existing = useQuery({ queryKey: ["my-cities"], queryFn: () => mine() });
  const [f, setF] = useState({ name: "", shortName: "", slug: "", sealUrl: "", primary: "#1d3f72", secondary: "#0f766e", emergencyAccent: "#b42318", phone: "", email: "", address: "", website: "", timezone: "America/Chicago", population: "", neighborhoods: "" });
  const [slugTouched, setSlugTouched] = useState(false);
  const [depts, setDepts] = useState<Dept[]>(departments.map((d) => d.id));
  const [spanish, setSpanish] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v, ...(k === "name" && !slugTouched ? { slug: slugify(v), shortName: p.shortName || "" } : {}) }));
  const inp = (k: keyof typeof f, label: string, opts: { type?: string; required?: boolean; help?: string; placeholder?: string } = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`r-${k}`}>{label}{opts.required && <span aria-hidden className="text-destructive"> *</span>}</Label>
      <Input id={`r-${k}`} type={opts.type ?? "text"} required={opts.required} placeholder={opts.placeholder} value={f[k]} onChange={(e) => { if (k === "slug") setSlugTouched(true); set(k, k === "slug" ? slugify(e.target.value) : e.target.value); }} aria-describedby={opts.help ? `r-${k}-h` : undefined} className={opts.type === "color" ? "h-11 p-1" : ""} />
      {opts.help && <p id={`r-${k}-h`} className="text-xs text-muted-foreground">{opts.help}</p>}
    </div>
  );
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError("");
    if (depts.length === 0) { setError("Pick at least one department."); return; }
    setBusy(true);
    try {
      const r = await reg({ data: { ...f, shortName: f.shortName || f.name.replace(/^(City|Town|Village) of /i, ""), population: Number(f.population) || 0, departments: depts, neighborhoods: f.neighborhoods.split(",").map((s) => s.trim()).filter(Boolean), spanish } });
      if (!r.ok) { setError(r.error); return; }
      toast.success("Your city is ready. Next: connect your email and text accounts.");
      await navigate({ to: "/$city/admin/settings", params: { city: r.slug } });
    } catch (err) {
      setError(err instanceof Error && err.message.includes("Demo") ? "Demo accounts can't register cities. Sign out and create your own account." : "Some details don't look right. Check each field and try again.");
    } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">Register your city</h1>
      <p className="mt-2 text-muted-foreground">Free for any city, town, county or special district. Takes about five minutes. You can change everything except the web address later.</p>
      {!!existing.data?.length && (
        <div className="mt-6 rounded-md border bg-surface p-4 text-sm">
          <p className="font-semibold">You're already on staff for:</p>
          <ul className="mt-1 flex flex-wrap gap-3">{existing.data.map((c) => <li key={c.slug}><Link to="/$city/admin" params={{ city: c.slug }} className="text-primary underline">{c.name}</Link></li>)}</ul>
        </div>
      )}
      <form onSubmit={submit} className="mt-8 space-y-8" noValidate={false}>
        <fieldset className="space-y-4 rounded-lg border bg-card p-5">
          <legend className="px-1 text-lg font-bold">Your city</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {inp("name", "Official name", { required: true, placeholder: "City of Springfield" })}
            {inp("shortName", "Short name", { placeholder: "Springfield", help: "Used in hashtags and short messages." })}
          </div>
          {inp("slug", "Web address", { required: true, help: `Your newsroom will be at commonwire.civicplexus.org/${f.slug || "your-city"}. Lowercase letters, numbers and dashes. Can't be changed later.` })}
          <div className="grid gap-4 sm:grid-cols-2">
            {inp("population", "Population", { type: "number", help: "Sets your ADA Title II deadline (2027 if 50,000+, otherwise 2028)." })}
            <div className="space-y-1"><Label htmlFor="r-tz">Time zone</Label><select id="r-tz" value={f.timezone} onChange={(e) => set("timezone", e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-2 text-sm">{zones.map((z) => <option key={z}>{z}</option>)}</select></div>
          </div>
        </fieldset>
        <fieldset className="space-y-4 rounded-lg border bg-card p-5">
          <legend className="px-1 text-lg font-bold">Brand</legend>
          {inp("sealUrl", "Seal or logo link", { placeholder: "https://yourcity.gov/seal.svg", help: "Optional. An https link to a square image." })}
          <div className="grid gap-4 sm:grid-cols-3">
            {inp("primary", "Primary color", { type: "color", help: "Pick a dark color so white text stays readable." })}
            {inp("secondary", "Secondary color", { type: "color" })}
            {inp("emergencyAccent", "Emergency color", { type: "color" })}
          </div>
        </fieldset>
        <fieldset className="space-y-4 rounded-lg border bg-card p-5">
          <legend className="px-1 text-lg font-bold">Public contact</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {inp("email", "Public email", { type: "email", required: true })}
            {inp("phone", "Phone")}
            {inp("website", "Official website", { placeholder: "https://yourcity.gov" })}
          </div>
          {inp("address", "Postal address", { required: true, help: "Required in every email footer by CAN-SPAM." })}
        </fieldset>
        <fieldset className="space-y-4 rounded-lg border bg-card p-5">
          <legend className="px-1 text-lg font-bold">Departments, neighborhoods & languages</legend>
          <div><p className="text-sm font-medium">Departments</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">{departments.map((d) => (
              <label key={d.id} className="flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm"><input type="checkbox" className="size-4" checked={depts.includes(d.id)} onChange={() => setDepts(depts.includes(d.id) ? depts.filter((x) => x !== d.id) : [...depts, d.id])} />{d.name}</label>
            ))}</div></div>
          {inp("neighborhoods", "Neighborhood zones", { placeholder: "Downtown, Northside, Lakeview", help: "Comma separated. Residents pick these when subscribing." })}
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={spanish} onChange={(e) => setSpanish(e.target.checked)} />Offer Spanish translations</label>
        </fieldset>
        <div className="rounded-lg border bg-surface p-5 text-sm">
          <p className="font-semibold">Next step: email and text accounts</p>
          <p className="mt-1 text-muted-foreground">After you create your city, you'll go straight to Settings to connect your own SendGrid or Amazon SES (email) and Twilio (text) accounts. Keys are encrypted and never shown again.</p>
        </div>
        {error && <p role="alert" className="font-medium text-destructive">{error}</p>}
        <Button type="submit" className="h-11 px-6" disabled={busy}>{busy ? "Creating…" : "Create my city"}</Button>
      </form>
    </div>
  );
}
