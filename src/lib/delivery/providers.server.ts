// Server-only delivery adapters. Read credentials from process.env inside each call.
import type { DeliveryResult, EmailAdapter, OutboundMessage, SmsAdapter } from "./types";

export const twilio: SmsAdapter = {
  name: "Twilio",
  async sendSms(m: OutboundMessage): Promise<DeliveryResult> {
    const sid = process.env["TWILIO_ACCOUNT_SID"], token = process.env["TWILIO_AUTH_TOKEN"], from = process.env["TWILIO_FROM_NUMBER"];
    if (!sid || !token || !from) return { ok: false, error: "Twilio not configured" };
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: m.to, From: from, Body: `${m.text} Reply STOP to opt out.` }),
    });
    const j = (await res.json()) as { sid?: string; message?: string };
    return res.ok ? { ok: true, providerId: j.sid ?? "" } : { ok: false, error: j.message ?? "Twilio error" };
  },
};

export const sendgrid: EmailAdapter = {
  name: "SendGrid",
  async sendEmail(m) {
    const key = process.env["SENDGRID_API_KEY"], from = process.env["EMAIL_FROM"];
    if (!key || !from) return { ok: false, error: "SendGrid not configured" };
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ personalizations: [{ to: [{ email: m.to }] }], from: { email: from }, subject: m.subject, content: [{ type: "text/plain", value: m.text }, { type: "text/html", value: m.html ?? m.text }], headers: { "List-Unsubscribe": `<${m.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
    });
    return res.ok ? { ok: true } : { ok: false, error: `SendGrid ${res.status}` };
  },
};

/** Amazon SES via its SESv2 HTTPS API. Requires an SES SMTP/API bridge or a signed request; see README. */
export const ses: EmailAdapter = {
  name: "Amazon SES",
  async sendEmail(m) {
    const endpoint = process.env["SES_RELAY_URL"], key = process.env["SES_RELAY_KEY"];
    if (!endpoint || !key) return { ok: false, error: "Amazon SES not configured" };
    const res = await fetch(endpoint, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(m) });
    return res.ok ? { ok: true } : { ok: false, error: `SES ${res.status}` };
  },
};

export function pickEmailAdapter(): EmailAdapter { return process.env["EMAIL_PROVIDER"] === "ses" ? ses : sendgrid; }
