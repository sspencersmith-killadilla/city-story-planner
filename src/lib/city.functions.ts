import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Rpc = { rpc: (fn: "has_city_role", args: { _city: string; _uid: string; _role: "drafter" | "reviewer" | "publisher" }) => PromiseLike<{ data: boolean | null }> };
async function hasRole(supabase: Rpc, city: string, uid: string, roles: ("drafter" | "reviewer" | "publisher")[]) {
  for (const r of roles) { const { data } = await supabase.rpc("has_city_role", { _city: city, _uid: uid, _role: r }); if (data) return true; }
  return false;
}
async function assertNotDemo(claims: { email?: unknown }) {
  const { isDemoEmail } = await import("./demo.server");
  if (isDemoEmail(typeof claims.email === "string" ? claims.email : null)) throw new Error("Demo accounts can't change settings");
}
async function assertRole(supabase: Rpc, city: string, uid: string, roles: ("drafter" | "reviewer" | "publisher")[]) {
  if (!(await hasRole(supabase, city, uid, roles))) throw new Error("Your role doesn't allow this");
}

const RESERVED = ["register", "docs", "demo", "security", "share", "admin", "api", "assets", "images", "files", "templates", "login"];
const deptIds = ["parks", "public-works", "council", "public-safety", "economic-dev", "communications"] as const;

export const registerCity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    name: z.string().trim().min(3).max(100),
    shortName: z.string().trim().min(2).max(40),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,40}$/),
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    emergencyAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    sealUrl: z.string().max(500).refine((v) => v === "" || /^https:\/\//.test(v), "Must be an https link"),
    phone: z.string().max(40), email: z.string().email().max(120), address: z.string().max(200), website: z.string().max(200),
    timezone: z.string().min(3).max(60),
    population: z.number().int().min(0).max(50_000_000),
    departments: z.array(z.enum(deptIds)).min(1),
    neighborhoods: z.array(z.string().trim().min(1).max(60)).max(40),
    spanish: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    if (RESERVED.includes(data.slug)) return { ok: false as const, error: "That web address is reserved. Pick another." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const names: Record<string, string> = { parks: "Parks & Rec", "public-works": "Public Works", council: "City Council", "public-safety": "Police/Fire", "economic-dev": "Economic Development", communications: "Communications" };
    const config = {
      cityName: data.name, shortName: data.shortName, sealUrl: data.sealUrl || "/commonwire-logo.svg",
      colors: { primary: data.primary, secondary: data.secondary, emergencyAccent: data.emergencyAccent },
      contact: { phone: data.phone, email: data.email, address: data.address, website: data.website },
      timezone: data.timezone, population: data.population,
      activeDepartments: data.departments.map((id) => ({ id, name: names[id] ?? id })),
      neighborhoods: data.neighborhoods,
      languages: data.spanish ? [{ code: "en", label: "English" }, { code: "es", label: "Español" }] : [{ code: "en", label: "English" }],
    };
    const { data: city, error } = await supabaseAdmin.from("cities").insert({ slug: data.slug, name: data.name, config, created_by: context.userId }).select("id,slug").single();
    if (error || !city) return { ok: false as const, error: error?.code === "23505" ? "That web address is already taken." : "Couldn't create the city." };
    await supabaseAdmin.from("city_staff").insert({ city_id: city.id, user_id: context.userId, role: "publisher" });
    const holding = [
      { id: `h-${city.id.slice(0, 8)}-1`, title: "Boil water advisory", scenario: "Water pressure loss or contamination", body: `${data.name} has issued a boil water advisory for [AREA]. Boil water for one minute before drinking or cooking. We will update you by [TIME].`, approvedBy: "Template" },
      { id: `h-${city.id.slice(0, 8)}-2`, title: "Severe weather", scenario: "Tornado or severe storm warning", body: `A [WARNING TYPE] is in effect for ${data.shortName} until [TIME]. Go indoors to a lowest-floor interior room now.`, approvedBy: "Template" },
      { id: `h-${city.id.slice(0, 8)}-3`, title: "Road closure", scenario: "Planned or emergency closure", body: `[STREET] is closed between [A] and [B] until [TIME]. Use [DETOUR] instead.`, approvedBy: "Template" },
    ];
    await supabaseAdmin.from("civic_docs").insert(holding.map((h) => ({ city_id: city.id, collection: "holding", id: h.id, data: h })));
    return { ok: true as const, slug: city.slug };
  });

export const updateCitySettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), configJson: z.string().max(20000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const cfg = JSON.parse(data.configJson) as Record<string, unknown>;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("cities").update({ config: cfg as never, name: String(cfg["cityName"] ?? "") }).eq("id", data.cityId);
    if (error) throw new Error("Couldn't save settings");
    return { ok: true };
  });

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: staff } = await supabaseAdmin.from("city_staff").select("user_id, role").eq("city_id", data.cityId);
    const out: { id: string; email: string; role: string }[] = [];
    for (const s of staff ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(s.user_id);
      out.push({ id: s.user_id, email: u.user?.email ?? "(unknown)", role: s.role });
    }
    return out;
  });

export const addStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), email: z.string().email(), role: z.enum(["drafter", "reviewer", "publisher"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let found: string | null = null;
    for (let page = 1; page <= 20 && !found; page++) {
      const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      found = list?.users.find((u) => u.email?.toLowerCase() === data.email.toLowerCase())?.id ?? null;
      if (!list || list.users.length < 200) break;
    }
    if (!found) return { ok: false as const, error: "No account uses that email yet. Ask them to create a staff account first, then add them." };
    const { error } = await supabaseAdmin.from("city_staff").upsert({ city_id: data.cityId, user_id: found, role: data.role }, { onConflict: "city_id,user_id" });
    return error ? { ok: false as const, error: "Couldn't add that person." } : { ok: true as const };
  });

export const setStaffRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), userId: z.string().uuid(), role: z.enum(["drafter", "reviewer", "publisher", "remove"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    if (data.userId === context.userId && data.role !== "publisher") throw new Error("You can't remove your own publisher role");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const q = data.role === "remove"
      ? supabaseAdmin.from("city_staff").delete().eq("city_id", data.cityId).eq("user_id", data.userId)
      : supabaseAdmin.from("city_staff").update({ role: data.role }).eq("city_id", data.cityId).eq("user_id", data.userId);
    const { error } = await q;
    if (error) throw new Error("Could not update role");
    return { ok: true };
  });

export const myCities = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("city_staff").select("role, cities(slug,name)").eq("user_id", context.userId);
    return (data ?? []).map((r) => { const c = r.cities as unknown as { slug: string; name: string } | null; return { slug: c?.slug ?? "", name: c?.name ?? "", role: r.role }; });
  });

/* ---------- Delivery providers ---------- */
const providerInput = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("twilio"), channel: z.literal("sms"), from: z.string().regex(/^\+[1-9]\d{6,14}$/, "Use +15551234567 format"), accountSid: z.string().regex(/^AC[0-9a-fA-F]{32}$/), authToken: z.string().min(16).max(128) }),
  z.object({ provider: z.literal("sendgrid"), channel: z.literal("email"), from: z.string().email(), apiKey: z.string().min(20).max(200) }),
  z.object({ provider: z.literal("ses"), channel: z.literal("email"), from: z.string().email(), accessKeyId: z.string().regex(/^[A-Z0-9]{16,32}$/), secretAccessKey: z.string().min(20).max(128), region: z.string().regex(/^[a-z]{2}-[a-z]+-\d$/) }),
]);

export const getProviders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertRole(context.supabase, data.cityId, context.userId, ["drafter", "reviewer", "publisher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin.from("city_delivery_providers").select("channel,provider,from_value,hint,updated_at").eq("city_id", data.cityId);
    return rows ?? [];
  });

export const saveProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), config: providerInput }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { encryptJson } = await import("./delivery/crypto.server");
    const c = data.config;
    const secret = c.provider === "twilio" ? { accountSid: c.accountSid, authToken: c.authToken } : c.provider === "sendgrid" ? { apiKey: c.apiKey } : { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey, region: c.region };
    const hint = c.provider === "twilio" ? `Account …${c.accountSid.slice(-4)}` : c.provider === "sendgrid" ? `Key …${c.apiKey.slice(-4)}` : `Key …${c.accessKeyId.slice(-4)} · ${c.region}`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("city_delivery_providers").upsert({ city_id: data.cityId, channel: c.channel, provider: c.provider, from_value: c.from, secret_ciphertext: await encryptJson(secret), hint, updated_by: context.userId, updated_at: new Date().toISOString() });
    if (error) throw new Error("Couldn't save provider");
    return { ok: true };
  });

export const removeProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), channel: z.enum(["email", "sms"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("city_delivery_providers").delete().eq("city_id", data.cityId).eq("channel", data.channel);
    return { ok: true };
  });

export const testProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), channel: z.enum(["email", "sms"]), to: z.string().min(5).max(120) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertNotDemo(context.claims);
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("city_delivery_providers").select("channel,provider,from_value,secret_ciphertext").eq("city_id", data.cityId).eq("channel", data.channel).maybeSingle();
    if (!row) return { ok: false, error: "No provider saved for this channel yet." };
    const { sendEmail, sendSms } = await import("./delivery/send.server");
    const r = data.channel === "sms"
      ? await sendSms(row, data.to, "CommonWire test message: your text provider is connected.")
      : await sendEmail(row, { to: data.to, subject: "CommonWire test email", text: "Your email provider is connected.", html: "<p>Your email provider is connected to CommonWire.</p>", unsubscribeUrl: "https://commonwire.civicplexus.org" });
    await supabaseAdmin.from("delivery_log").insert({ city_id: data.cityId, channel: data.channel, recipient: data.to, subject: "Test", kind: "test", status: r.ok ? "sent" : "failed", ...(r.error ? { error: r.error } : {}) });
    return r.ok ? { ok: true, error: null } : { ok: false, error: r.error ?? "Provider rejected the message" };
  });

export const deliverPublishedPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cityId: z.string().uuid(), postId: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertRole(context.supabase, data.cityId, context.userId, ["publisher"]);
    const { data: doc } = await context.supabase.from("civic_docs").select("data").eq("city_id", data.cityId).eq("collection", "posts").eq("id", data.postId).maybeSingle();
    const post = doc?.data as unknown as import("./delivery/service.server").PostForDelivery & { status?: string } | undefined;
    if (!post || post.status !== "published") throw new Error("Post is not published");
    const { deliverPost } = await import("./delivery/service.server");
    return deliverPost(data.cityId, { id: post.id, slug: post.slug, title: post.title, summary: post.summary ?? "", sms: post.sms ?? post.title, emailSubject: post.emailSubject ?? post.title, segments: post.segments ?? { neighborhoods: [], topics: [] } });
  });
