import { decryptJson } from "./crypto.server";
import { signedAwsPost } from "./sigv4.server";
import type { DeliveryResult, OutboundEmail, ProviderId, SendgridCreds, SesCreds, TwilioCreds } from "./types";

export interface ProviderRow { channel: string; provider: string; from_value: string; secret_ciphertext: string }

async function errText(res: Response) {
  const t = await res.text();
  return `${res.status} ${t.slice(0, 300)}`;
}

export async function sendSms(row: ProviderRow, to: string, body: string): Promise<DeliveryResult> {
  if (row.provider !== "twilio") return { ok: false, error: "Unsupported SMS provider" };
  const c = await decryptJson<TwilioCreds>(row.secret_ciphertext);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${c.accountSid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${c.accountSid}:${c.authToken}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: to, From: row.from_value, Body: body }),
  });
  return res.ok ? { ok: true } : { ok: false, error: await errText(res) };
}

export async function sendEmail(row: ProviderRow, m: OutboundEmail): Promise<DeliveryResult> {
  const provider = row.provider as ProviderId;
  if (provider === "sendgrid") {
    const c = await decryptJson<SendgridCreds>(row.secret_ciphertext);
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${c.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: m.to }] }], from: { email: row.from_value }, subject: m.subject,
        content: [{ type: "text/plain", value: m.text }, { type: "text/html", value: m.html }],
        headers: { "List-Unsubscribe": `<${m.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }),
    });
    return res.ok ? { ok: true } : { ok: false, error: await errText(res) };
  }
  if (provider === "ses") {
    const c = await decryptJson<SesCreds>(row.secret_ciphertext);
    const body = JSON.stringify({
      FromEmailAddress: row.from_value, Destination: { ToAddresses: [m.to] },
      Content: { Simple: { Subject: { Data: m.subject }, Body: { Text: { Data: m.text }, Html: { Data: m.html } },
        Headers: [{ Name: "List-Unsubscribe", Value: `<${m.unsubscribeUrl}>` }, { Name: "List-Unsubscribe-Post", Value: "List-Unsubscribe=One-Click" }] } },
    });
    const res = await signedAwsPost({ url: `https://email.${c.region}.amazonaws.com/v2/email/outbound-emails`, region: c.region, service: "ses", body, accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey });
    return res.ok ? { ok: true } : { ok: false, error: await errText(res) };
  }
  return { ok: false, error: "Unsupported email provider" };
}

export function emailHtml(opts: { cityName: string; address: string; title: string; summary: string; link: string; linkLabel: string; unsubscribeUrl: string; primary: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;background:#ffffff">
<div style="background:${opts.primary};color:#ffffff;padding:16px 24px;font-weight:700">${esc(opts.cityName)}</div>
<div style="padding:24px"><h1 style="font-size:22px;margin:0 0 12px">${esc(opts.title)}</h1><p style="font-size:16px;line-height:1.5">${esc(opts.summary)}</p>
<p><a href="${opts.link}" style="display:inline-block;background:${opts.primary};color:#ffffff;padding:10px 16px;border-radius:6px;text-decoration:none">${esc(opts.linkLabel)}</a></p>
<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"><p style="font-size:12px;color:#475569">${esc(opts.cityName)} · ${esc(opts.address)}<br>You subscribed to these updates. <a href="${opts.unsubscribeUrl}" style="color:#475569">Unsubscribe in one click</a>.</p></div></div></body></html>`;
}
