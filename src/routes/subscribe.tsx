import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, MailCheck } from "lucide-react";
import { useState } from "react";
import { cityConfig, type DepartmentId } from "@/city.config";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { newId, useCivic } from "@/lib/store";

type Search = { token?: string; confirm?: string };
export const Route = createFileRoute("/subscribe")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["token"] === "string" ? { token: s["token"] } : {}),
    ...(typeof s["confirm"] === "string" ? { confirm: s["confirm"] } : {}),
  }),
  head: () => pageHead("Subscription center", "Choose exactly which city alerts you get by email or text. No account needed. Unsubscribe in one click."),
  component: SubscribePage,
});

const SMS_CONSENT = `By checking this box, I agree to receive recurring automated text messages from the ${cityConfig.cityName} at the number provided about the topics I selected. Consent is not a condition of any purchase or service. Msg & data rates may apply. Reply STOP to cancel, HELP for help.`;
const EMAIL_CONSENT = `I agree to receive emails from the ${cityConfig.cityName} about the topics I selected. Every email includes a one-click unsubscribe link.`;

function SubscribePage() {
  const { state, update, t } = useCivic();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [contact, setContact] = useState("");
  const [topics, setTopics] = useState<DepartmentId[]>([]);
  const [zones, setZones] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  const tokenSub = search.token ? state.subscribers.find((s) => s.token === search.token) : undefined;
  if (search.token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        {!tokenSub ? <h1 className="text-2xl font-bold">This link is no longer valid.</h1>
          : search.confirm ? (
            <div role="status"><CheckCircle2 className="size-10 text-success" aria-hidden /><h1 className="mt-3 text-2xl font-bold">Subscription confirmed</h1>
              <p className="mt-2 text-muted-foreground">You'll get {tokenSub.channel === "sms" ? "texts" : "emails"} about the topics you chose. Use the unsubscribe link in any message to stop.</p></div>
          ) : (
            <div><h1 className="text-2xl font-bold">Unsubscribe</h1>
              {tokenSub.status === "unsubscribed" ? <p role="status" className="mt-3">You are unsubscribed. You won't receive any more messages.</p> : (
                <><p className="mt-2 text-muted-foreground">Stop all messages to this {tokenSub.channel === "sms" ? "phone number" : "email address"}?</p>
                  <Button className="mt-4 h-11" onClick={() => update((s) => ({ ...s, subscribers: s.subscribers.map((x) => x.token === search.token ? { ...x, status: "unsubscribed" } : x) }))}>Unsubscribe from everything</Button></>
              )}</div>
          )}
      </div>
    );
  }

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = channel === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) : /^\+?[0-9 ()-]{10,16}$/.test(contact);
    if (!valid) return setError(channel === "email" ? "Enter a valid email address." : "Enter a valid 10-digit phone number.");
    if (topics.length === 0) return setError("Choose at least one topic.");
    if (!consent) return setError("Please check the consent box to continue.");
    setError("");
    const token = newId("tok");
    update((s) => ({ ...s, subscribers: [...s.subscribers, { id: newId("s"), channel, contact, topics, zones, zone: zones[0] ?? "Citywide", status: "pending", token, createdAt: new Date().toISOString(), consent: { at: new Date().toISOString(), text: channel === "sms" ? SMS_CONSENT : EMAIL_CONSENT } }] }));
    setPendingToken(token);
  };
  const confirm = () => {
    update((s) => ({ ...s, subscribers: s.subscribers.map((x) => x.token === pendingToken ? { ...x, status: "active", consent: { ...x.consent, confirmedAt: new Date().toISOString() } } : x) }));
    navigate({ to: "/subscribe", search: { token: pendingToken!, confirm: "1" } });
  };

  if (pendingToken) return (
    <div className="mx-auto max-w-xl px-4 py-16" role="status">
      <MailCheck className="size-10 text-primary" aria-hidden />
      <h1 className="mt-3 text-2xl font-bold">Check your {channel === "sms" ? "phone" : "inbox"}</h1>
      <p className="mt-2 text-muted-foreground">We sent a confirmation {channel === "sms" ? "text (reply YES)" : "email with a link"}. Your subscription starts only after you confirm. This is called double opt-in.</p>
      <div className="mt-6 rounded-lg border border-dashed bg-surface p-4 text-sm"><p className="font-medium">Demo mode: no message provider is connected yet.</p><Button variant="outline" className="mt-3" onClick={confirm}>Simulate clicking the confirmation link</Button></div>
    </div>
  );

  const box = "flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm has-checked:border-primary has-checked:bg-secondary";
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">{t("sub.title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("sub.lead")}</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-8">
        <fieldset><legend className="font-semibold">How should we reach you?</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["email", "sms"] as const).map((c) => <label key={c} className={box}><input type="radio" name="channel" checked={channel === c} onChange={() => { setChannel(c); setConsent(false); }} className="size-4" />{c === "email" ? "Email" : "Text message (SMS)"}</label>)}
          </div>
          <label htmlFor="contact" className="mt-4 block text-sm font-medium">{channel === "email" ? "Email address" : "Mobile phone number"}</label>
          <input id="contact" type={channel === "email" ? "email" : "tel"} autoComplete={channel === "email" ? "email" : "tel"} value={contact} onChange={(e) => setContact(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" aria-describedby={error ? "sub-error" : undefined} />
        </fieldset>
        <fieldset><legend className="font-semibold">Topics and departments</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{cityConfig.activeDepartments.map((d) => <label key={d.id} className={box}><input type="checkbox" className="size-4" checked={topics.includes(d.id)} onChange={() => setTopics((x) => toggle(x, d.id))} />{d.name}</label>)}</div>
        </fieldset>
        <fieldset><legend className="font-semibold">Neighborhood zones <span className="font-normal text-muted-foreground">(optional; leave blank for citywide)</span></legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{cityConfig.neighborhoods.map((z) => <label key={z} className={box}><input type="checkbox" className="size-4" checked={zones.includes(z)} onChange={() => setZones((x) => toggle(x, z))} />{z}</label>)}</div>
        </fieldset>
        <label className="flex items-start gap-3 rounded-md border bg-surface p-4 text-sm"><input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>{channel === "sms" ? SMS_CONSENT : EMAIL_CONSENT}</span></label>
        {error && <p id="sub-error" role="alert" className="font-medium text-destructive">{error}</p>}
        <Button type="submit" className="h-11 px-6">Subscribe</Button>
        <p className="text-xs text-muted-foreground">We keep a record of your consent as required by law. Your contact details are never published in the public archive.</p>
      </form>
    </div>
  );
}
