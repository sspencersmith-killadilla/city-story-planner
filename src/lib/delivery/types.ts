/** Pluggable delivery adapters. Cities bring their own provider accounts. */
export interface OutboundMessage { to: string; subject?: string; text: string; html?: string; unsubscribeUrl: string }
export interface DeliveryResult { ok: boolean; providerId?: string; error?: string }
export interface SmsAdapter { name: string; sendSms(msg: OutboundMessage): Promise<DeliveryResult> }
export interface EmailAdapter { name: string; sendEmail(msg: OutboundMessage): Promise<DeliveryResult> }

/** CAN-SPAM: every commercial-style email carries a postal address and unsubscribe link. */
export function canSpamFooter(cityName: string, address: string, unsubscribeUrl: string): string {
  return `<hr><p style="font-size:12px;color:#475569">${cityName} · ${address}<br>You subscribed to these updates. <a href="${unsubscribeUrl}">Unsubscribe in one click</a>.</p>`;
}
