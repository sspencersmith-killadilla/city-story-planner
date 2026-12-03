/** Pluggable delivery adapters. Cities bring their own provider accounts (entered in Staff console → Settings). */
export type ProviderId = "twilio" | "sendgrid" | "ses";
export interface TwilioCreds { accountSid: string; authToken: string }
export interface SendgridCreds { apiKey: string }
export interface SesCreds { accessKeyId: string; secretAccessKey: string; region: string }
export interface OutboundEmail { to: string; subject: string; text: string; html: string; unsubscribeUrl: string }
export interface DeliveryResult { ok: boolean; error?: string }

/** CAN-SPAM footer: postal address + one-click unsubscribe on every email. */
export function canSpamFooter(cityName: string, address: string, unsubscribeUrl: string): string {
  return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"><p style="font-size:12px;color:#475569">${cityName} · ${address}<br>You subscribed to these updates. <a href="${unsubscribeUrl}">Unsubscribe in one click</a>.</p>`;
}
