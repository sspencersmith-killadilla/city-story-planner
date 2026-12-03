import { getRequestHeader } from "@tanstack/react-start/server";
import { emailHtml, sendEmail, sendSms, type ProviderRow } from "./send.server";

type Admin = Awaited<ReturnType<typeof admin>>;
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export function siteOrigin(): string {
  const host = getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "commonwire.civicplexus.org";
  const proto = host.startsWith("localhost") ? "http" : "https";
  return `${proto}://${host}`;
}

async function cityAndProviders(db: Admin, cityId: string) {
  const [{ data: city }, { data: providers }] = await Promise.all([
    db.from("cities").select("slug,name,config").eq("id", cityId).single(),
    db.from("city_delivery_providers").select("channel,provider,from_value,secret_ciphertext").eq("city_id", cityId),
  ]);
  const cfg = (city?.config ?? {}) as { cityName?: string; contact?: { address?: string }; colors?: { primary?: string } };
  return {
    slug: city?.slug ?? "", name: cfg.cityName ?? city?.name ?? "Your city", address: cfg.contact?.address ?? "", primary: cfg.colors?.primary ?? "#1d3f72",
    email: (providers ?? []).find((p) => p.channel === "email") as ProviderRow | undefined,
    sms: (providers ?? []).find((p) => p.channel === "sms") as ProviderRow | undefined,
  };
}

async function logDelivery(db: Admin, row: { city_id: string; channel: string; recipient: string; subject: string; post_id?: string; kind: string; status: "sent" | "failed" | "skipped"; error?: string }) {
  await db.from("delivery_log").insert(row);
}

export async function sendConfirmation(cityId: string, channel: "email" | "sms", contact: string, token: string): Promise<boolean> {
  const db = await admin();
  const c = await cityAndProviders(db, cityId);
  const confirmUrl = `${siteOrigin()}/${c.slug}/subscribe?token=${token}&confirm=1`;
  const unsubscribeUrl = `${siteOrigin()}/${c.slug}/subscribe?token=${token}`;
  const provider = channel === "email" ? c.email : c.sms;
  if (!provider) {
    await logDelivery(db, { city_id: cityId, channel, recipient: contact, subject: "Confirm subscription", kind: "confirmation", status: "skipped", error: "No provider configured" });
    return false;
  }
  const r = channel === "email"
    ? await sendEmail(provider, { to: contact, subject: `Confirm your ${c.name} alerts`, text: `Confirm your subscription: ${confirmUrl}`, unsubscribeUrl,
        html: emailHtml({ cityName: c.name, address: c.address, title: "Confirm your subscription", summary: "Click the button to start receiving the updates you chose. If you didn't ask for this, ignore this email.", link: confirmUrl, linkLabel: "Confirm subscription", unsubscribeUrl, primary: c.primary }) })
    : await sendSms(provider, contact, `${c.name}: confirm your alerts at ${confirmUrl} . Msg & data rates may apply. Reply STOP to cancel.`);
  await logDelivery(db, { city_id: cityId, channel, recipient: contact, subject: "Confirm subscription", kind: "confirmation", status: r.ok ? "sent" : "failed", ...(r.error ? { error: r.error } : {}) });
  return r.ok;
}

export interface PostForDelivery { id: string; slug: string; title: string; summary: string; sms: string; emailSubject: string; segments: { neighborhoods: string[]; topics: string[] } }

export async function deliverPost(cityId: string, post: PostForDelivery) {
  const db = await admin();
  const c = await cityAndProviders(db, cityId);
  const { data: subs } = await db.from("subscribers").select("channel,contact,token,topics,zones").eq("city_id", cityId).eq("status", "active");
  const matches = (subs ?? []).filter((s) => s.topics.some((t) => post.segments.topics.includes(t)) && (post.segments.neighborhoods.length === 0 || s.zones.length === 0 || s.zones.some((z) => post.segments.neighborhoods.includes(z))));
  const link = `${siteOrigin()}/${c.slug}/news/${post.slug}`;
  const counts = { email: 0, sms: 0, failed: 0, skipped: 0 };
  const queue = [...matches];
  const worker = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const unsubscribeUrl = `${siteOrigin()}/${c.slug}/subscribe?token=${s.token}`;
      const provider = s.channel === "email" ? c.email : c.sms;
      if (!provider) { counts.skipped++; continue; }
      const r = s.channel === "email"
        ? await sendEmail(provider, { to: s.contact, subject: post.emailSubject || post.title, text: `${post.summary}\n\n${link}\n\nUnsubscribe: ${unsubscribeUrl}`, unsubscribeUrl,
            html: emailHtml({ cityName: c.name, address: c.address, title: post.title, summary: post.summary, link, linkLabel: "Read the full notice", unsubscribeUrl, primary: c.primary }) })
        : await sendSms(provider, s.contact, `${post.sms} Reply STOP to opt out.`);
      if (r.ok) counts[s.channel as "email" | "sms"]++; else counts.failed++;
      await logDelivery(db, { city_id: cityId, channel: s.channel, recipient: s.contact, subject: post.title, post_id: post.id, kind: "notice", status: r.ok ? "sent" : "failed", ...(r.error ? { error: r.error } : {}) });
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  return { ...counts, matched: matches.length, emailConfigured: !!c.email, smsConfigured: !!c.sms };
}
