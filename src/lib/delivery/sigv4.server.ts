// Minimal AWS Signature V4 for JSON POST requests (used for Amazon SES v2).
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hmac(k: ArrayBuffer | Uint8Array<ArrayBuffer>, s: string) {
  const ck = await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", ck, enc.encode(s));
}
export async function signedAwsPost(opts: { url: string; region: string; service: string; body: string; accessKeyId: string; secretAccessKey: string }) {
  const u = new URL(opts.url);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const payloadHash = await sha(opts.body);
  const canonicalHeaders = `content-type:application/json\nhost:${u.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
  const canonical = ["POST", u.pathname, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${date}/${opts.region}/${opts.service}/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha(canonical)].join("\n");
  let k = await hmac(enc.encode(`AWS4${opts.secretAccessKey}`), date);
  k = await hmac(k, opts.region); k = await hmac(k, opts.service); k = await hmac(k, "aws4_request");
  const signature = hex(await hmac(k, toSign));
  return fetch(opts.url, {
    method: "POST", body: opts.body,
    headers: {
      "content-type": "application/json", "x-amz-date": amzDate, "x-amz-content-sha256": payloadHash,
      authorization: `AWS4-HMAC-SHA256 Credential=${opts.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  });
}
