import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useCity } from "@/lib/city-context";
import { addStaff, getProviders, listStaff, removeProvider, saveProvider, setStaffRole, testProvider, updateCitySettings } from "@/lib/city.functions";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/admin/settings")({ component: Settings });

const select = "h-11 w-full rounded-md border border-input bg-background px-2 text-sm";

function Settings() {
  const { user, email } = useCivic();
  const isDemo = !!email?.endsWith("@demo.commonwire.org");
  const isPublisher = user.role === "publisher" && !isDemo;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Settings</h1>
        <p className="text-muted-foreground">{isDemo ? "Settings are locked for demo accounts. In a real city, Publishers connect their own email and text accounts, add staff and edit the city profile here." : isPublisher ? "Your city's profile, staff, and the email and text accounts CommonWire sends through." : "Only Publishers can change settings. You can see which delivery accounts are connected."}</p>
      </div>
      <Providers canEdit={isPublisher} />
      {isPublisher && <Staff />}
      {isPublisher && <Profile />}
      <DeliveryLog />
    </div>
  );
}

/* ---------- Delivery providers ---------- */
function Providers({ canEdit }: { canEdit: boolean }) {
  const city = useCity();
  const get = useServerFn(getProviders);
  const q = useQuery({ queryKey: ["providers", city.id], queryFn: () => get({ data: { cityId: city.id } }) });
  const rows = q.data ?? [];
  return (
    <section aria-labelledby="prov" className="rounded-lg border bg-card p-5">
      <h2 id="prov" className="text-lg font-bold">Email & text delivery</h2>
      <p className="mt-1 text-sm text-muted-foreground">Connect your city's own accounts. Keys are encrypted when saved and can never be viewed again — only replaced. Subscription confirmations and published notices are sent through these accounts.</p>
      {q.isPending ? <p role="status" className="mt-4 text-sm">Loading…</p> : (
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <ProviderCard channel="email" row={rows.find((r) => r.channel === "email")} canEdit={canEdit} />
          <ProviderCard channel="sms" row={rows.find((r) => r.channel === "sms")} canEdit={canEdit} />
        </div>
      )}
    </section>
  );
}

type Row = { channel: string; provider: string; from_value: string; hint: string; updated_at: string };
const providerName: Record<string, string> = { twilio: "Twilio", sendgrid: "SendGrid", ses: "Amazon SES" };

function ProviderCard({ channel, row, canEdit }: { channel: "email" | "sms"; row: Row | undefined; canEdit: boolean }) {
  const city = useCity();
  const qc = useQueryClient();
  const save = useServerFn(saveProvider);
  const remove = useServerFn(removeProvider);
  const test = useServerFn(testProvider);
  const [editing, setEditing] = useState(false);
  const [provider, setProvider] = useState<"sendgrid" | "ses" | "twilio">(channel === "sms" ? "twilio" : "sendgrid");
  const [f, setF] = useState<Record<string, string>>({ region: "us-east-1" });
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (k: string, label: string, opts: { type?: string; placeholder?: string; help?: string } = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`${channel}-${k}`}>{label}</Label>
      <Input id={`${channel}-${k}`} type={opts.type ?? "text"} autoComplete="off" required placeholder={opts.placeholder} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-describedby={opts.help ? `${channel}-${k}-help` : undefined} />
      {opts.help && <p id={`${channel}-${k}-help`} className="text-xs text-muted-foreground">{opts.help}</p>}
    </div>
  );
  const onSave = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const config = provider === "twilio"
        ? { provider, channel: "sms" as const, from: f["from"] ?? "", accountSid: f["accountSid"] ?? "", authToken: f["authToken"] ?? "" }
        : provider === "sendgrid"
          ? { provider, channel: "email" as const, from: f["from"] ?? "", apiKey: f["apiKey"] ?? "" }
          : { provider, channel: "email" as const, from: f["from"] ?? "", accessKeyId: f["accessKeyId"] ?? "", secretAccessKey: f["secretAccessKey"] ?? "", region: f["region"] ?? "" };
      await save({ data: { cityId: city.id, config } });
      setF({ region: "us-east-1" }); setEditing(false);
      await qc.invalidateQueries({ queryKey: ["providers", city.id] });
      toast.success("Saved. Send a test message to make sure it works.");
    } catch (err) {
      const msg = err instanceof Error && err.message.includes("format") ? "Check the phone number format (+15551234567)." : "Some details don't look right. Check each field and try again.";
      toast.error(msg);
    } finally { setBusy(false); }
  };
  const title = channel === "email" ? "Email" : "Text messages (SMS)";
  return (
    <div className="rounded-md border p-4">
      <h3 className="font-bold">{title}</h3>
      {row ? (
        <p className="mt-1 text-sm"><span className="font-medium text-success">Connected</span> · {providerName[row.provider]} · from <strong>{row.from_value}</strong> · {row.hint}</p>
      ) : <p className="mt-1 text-sm text-muted-foreground">Not connected. {channel === "email" ? "Email" : "Text"} subscribers won't receive messages until you connect an account.</p>}
      {canEdit && row && !editing && (
        <div className="mt-3 space-y-3">
          <form className="flex flex-wrap items-end gap-2" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true);
            const r = await test({ data: { cityId: city.id, channel, to } }).catch(() => ({ ok: false, error: "Couldn't reach the server." }));
            setBusy(false);
            if (r.ok) toast.success(`Test sent to ${to}.`); else toast.error(`The provider refused the test: ${r.error}`);
          }}>
            <div className="min-w-0 flex-1 space-y-1"><Label htmlFor={`${channel}-test`}>Send a test to</Label><Input id={`${channel}-test`} required value={to} onChange={(e) => setTo(e.target.value)} placeholder={channel === "email" ? "you@city.gov" : "+15551234567"} /></div>
            <Button type="submit" disabled={busy}>Send test</Button>
          </form>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>Replace account</Button>
            <Button variant="ghost" onClick={async () => { if (!confirm(`Disconnect ${title.toLowerCase()}? Messages on this channel will stop.`)) return; await remove({ data: { cityId: city.id, channel } }); await qc.invalidateQueries({ queryKey: ["providers", city.id] }); toast.success("Disconnected"); }}>Disconnect</Button>
          </div>
        </div>
      )}
      {canEdit && (!row || editing) && (
        <form className="mt-4 space-y-3" onSubmit={onSave}>
          {channel === "email" && (
            <div className="space-y-1"><Label htmlFor="email-provider">Provider</Label>
              <select id="email-provider" className={select} value={provider} onChange={(e) => setProvider(e.target.value as "sendgrid" | "ses")}><option value="sendgrid">SendGrid</option><option value="ses">Amazon SES</option></select></div>
          )}
          {channel === "sms" && <p className="text-sm">Provider: <strong>Twilio</strong></p>}
          {provider === "twilio" && <>
            {field("accountSid", "Account SID", { placeholder: "AC…", help: "Twilio Console → Account info." })}
            {field("authToken", "Auth token", { type: "password" })}
            {field("from", "Sending phone number", { placeholder: "+15551234567", help: "A Twilio number you own, in +1 format. Turn on SMS Pumping Protection and limit Geo Permissions to your country in Twilio." })}
          </>}
          {provider === "sendgrid" && <>
            {field("apiKey", "API key", { type: "password", placeholder: "SG.…", help: "SendGrid → Settings → API Keys, with Mail Send permission." })}
            {field("from", "From address", { type: "email", placeholder: "alerts@city.gov", help: "Must be a verified sender or domain in SendGrid." })}
          </>}
          {provider === "ses" && <>
            {field("accessKeyId", "Access key ID", { placeholder: "AKIA…", help: "An IAM user limited to ses:SendEmail." })}
            {field("secretAccessKey", "Secret access key", { type: "password" })}
            {field("region", "Region", { placeholder: "us-east-1" })}
            {field("from", "From address", { type: "email", placeholder: "alerts@city.gov", help: "Must be a verified identity in SES (and out of the SES sandbox for real sends)." })}
          </>}
          <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save securely"}</Button>{editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}</div>
        </form>
      )}
    </div>
  );
}

/* ---------- Staff ---------- */
function Staff() {
  const city = useCity();
  const { log, user } = useCivic();
  const list = useServerFn(listStaff);
  const add = useServerFn(addStaff);
  const setRole = useServerFn(setStaffRole);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["staff", city.id], queryFn: () => list({ data: { cityId: city.id } }) });
  const [email, setEmail] = useState("");
  const [role, setNewRole] = useState<"drafter" | "reviewer" | "publisher">("drafter");
  return (
    <section aria-labelledby="staff" className="rounded-lg border bg-card p-5">
      <h2 id="staff" className="text-lg font-bold">Staff</h2>
      <p className="text-sm text-muted-foreground">Department Drafter writes, PIO Reviewer approves, Publisher publishes and manages settings. People create their own staff account first, then you add them here.</p>
      <form className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end" onSubmit={async (e) => {
        e.preventDefault();
        const r = await add({ data: { cityId: city.id, email, role } }).catch(() => ({ ok: false as const, error: "Couldn't add that person." }));
        if (!r.ok) { toast.error(r.error); return; }
        log("added staff", `${email} as ${role}`); setEmail("");
        await qc.invalidateQueries({ queryKey: ["staff", city.id] }); toast.success("Added to staff");
      }}>
        <div className="space-y-1"><Label htmlFor="staff-email">Email</Label><Input id="staff-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="staff-role">Role</Label><select id="staff-role" className={select} value={role} onChange={(e) => setNewRole(e.target.value as typeof role)}><option value="drafter">Department Drafter</option><option value="reviewer">PIO Reviewer</option><option value="publisher">Publisher</option></select></div>
        <Button type="submit">Add</Button>
      </form>
      {q.isPending ? <p role="status" className="mt-3 text-sm">Loading staff…</p> : q.isError ? <p className="mt-3 text-sm">Couldn't load staff.</p> : (
        <ul className="mt-4 divide-y">{q.data.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
            <span className="min-w-0 truncate">{s.email}{s.id === user.id && " (you)"}</span>
            <select aria-label={`Role for ${s.email}`} value={s.role} disabled={s.id === user.id} onChange={async (e) => {
              const v = e.target.value as "drafter" | "reviewer" | "publisher" | "remove";
              if (v === "remove" && !confirm(`Remove ${s.email} from staff?`)) return;
              try { await setRole({ data: { cityId: city.id, userId: s.id, role: v } }); log(v === "remove" ? "removed staff" : "changed staff role", `${s.email} → ${v}`); await qc.invalidateQueries({ queryKey: ["staff", city.id] }); toast.success("Staff updated"); }
              catch { toast.error("Couldn't change that role."); }
            }} className="h-9 rounded-md border border-input bg-background px-2">
              <option value="drafter">Department Drafter</option><option value="reviewer">PIO Reviewer</option><option value="publisher">Publisher</option><option value="remove">Remove from staff</option>
            </select>
          </li>))}</ul>
      )}
    </section>
  );
}

/* ---------- City profile ---------- */
function Profile() {
  const city = useCity();
  const router = useRouter();
  const save = useServerFn(updateCitySettings);
  const [cfg, setCfg] = useState({ cityName: city.cityName, shortName: city.shortName, sealUrl: city.sealUrl, primary: city.colors.primary, secondary: city.colors.secondary, emergencyAccent: city.colors.emergencyAccent, phone: city.contact.phone, email: city.contact.email, address: city.contact.address, website: city.contact.website, timezone: city.timezone, neighborhoods: city.neighborhoods.join(", ") });
  const inp = (k: keyof typeof cfg, label: string, type = "text") => (
    <div className="space-y-1"><Label htmlFor={`cfg-${k}`}>{label}</Label><Input id={`cfg-${k}`} type={type} value={cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })} className={type === "color" ? "h-11 p-1" : ""} /></div>
  );
  return (
    <section aria-labelledby="profile" className="rounded-lg border bg-card p-5">
      <h2 id="profile" className="text-lg font-bold">City profile</h2>
      <p className="text-sm text-muted-foreground">Shown on your public newsroom and in every email footer (required by CAN-SPAM). Colors must keep text readable: dark primary colors work best.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault();
        const { id: _id, slug: _slug, ...base } = city;
        const next = { ...base, cityName: cfg.cityName, shortName: cfg.shortName, sealUrl: cfg.sealUrl, timezone: cfg.timezone,
          colors: { primary: cfg.primary, secondary: cfg.secondary, emergencyAccent: cfg.emergencyAccent },
          contact: { phone: cfg.phone, email: cfg.email, address: cfg.address, website: cfg.website },
          neighborhoods: cfg.neighborhoods.split(",").map((s) => s.trim()).filter(Boolean) };
        try { await save({ data: { cityId: city.id, configJson: JSON.stringify(next) } }); await router.invalidate(); toast.success("City profile saved"); }
        catch { toast.error("Couldn't save the profile."); }
      }}>
        {inp("cityName", "Official name")}{inp("shortName", "Short name")}
        {inp("sealUrl", "Seal or logo link")}{inp("timezone", "Time zone")}
        {inp("primary", "Primary color", "color")}{inp("secondary", "Secondary color", "color")}{inp("emergencyAccent", "Emergency color", "color")}
        {inp("phone", "Phone")}{inp("email", "Public email", "email")}{inp("website", "Official website")}
        <div className="sm:col-span-2">{inp("address", "Postal address")}</div>
        <div className="sm:col-span-2">{inp("neighborhoods", "Neighborhood zones (comma separated)")}</div>
        <div className="sm:col-span-2"><Button type="submit">Save profile</Button></div>
      </form>
    </section>
  );
}

/* ---------- Delivery log ---------- */
function DeliveryLog() {
  const city = useCity();
  const q = useQuery({
    queryKey: ["delivery-log", city.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("delivery_log").select("id,channel,recipient,subject,kind,status,error,created_at").eq("city_id", city.id).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  return (
    <section aria-labelledby="dlog" className="rounded-lg border bg-card p-5">
      <h2 id="dlog" className="text-lg font-bold">Delivery log</h2>
      <p className="text-sm text-muted-foreground">Last 50 messages. Staff only — never shown publicly.</p>
      {q.isPending ? <p role="status" className="mt-3 text-sm">Loading…</p> : !q.data?.length ? <p className="mt-3 text-sm">No messages sent yet.</p> : (
        <div className="mt-3 max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Delivery log table"><table className="w-full text-sm">
          <thead className="sticky top-0 bg-card text-left text-muted-foreground"><tr><th scope="col" className="py-2">When</th><th scope="col">Channel</th><th scope="col">To</th><th scope="col">Message</th><th scope="col">Status</th></tr></thead>
          <tbody>{q.data.map((r) => (
            <tr key={r.id} className="border-t align-top"><td className="py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td><td>{r.channel === "sms" ? "Text" : "Email"}</td><td className="break-all">{r.recipient}</td><td>{r.subject} <span className="text-muted-foreground">({r.kind})</span></td>
              <td><span className={r.status === "sent" ? "text-success" : r.status === "failed" ? "text-destructive" : "text-muted-foreground"}>{r.status}</span>{r.error && <span className="block max-w-xs truncate text-xs text-muted-foreground" title={r.error}>{r.error}</span>}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </section>
  );
}
