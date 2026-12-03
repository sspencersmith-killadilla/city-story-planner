import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const departmentIds = ["parks", "public-works", "council", "public-safety", "economic-dev", "communications"] as const;

export const subscribe = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      cityId: z.string().uuid(),
      channel: z.enum(["email", "sms"]),
      contact: z.string().trim().min(5).max(120),
      topics: z.array(z.enum(departmentIds)).min(1).max(10),
      zones: z.array(z.string().max(60)).max(20),
      consentText: z.string().min(20).max(1000),
    }).refine((v) => (v.channel === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.contact) : /^\+?[0-9 ()-]{10,16}$/.test(v.contact)), { message: "Invalid contact" }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("subscribers")
      .insert({ city_id: data.cityId, channel: data.channel, contact: data.contact, topics: data.topics, zones: data.zones, consent_text: data.consentText, status: "pending" })
      .select("token")
      .single();
    if (error || !row) {
      console.error("subscribe failed", error);
      return { ok: false as const, token: null, confirmationSent: false };
    }
    const { sendConfirmation } = await import("./delivery/service.server");
    const sent = await sendConfirmation(data.cityId, data.channel, data.contact, row.token).catch(() => false);
    return { ok: true as const, token: row.token, confirmationSent: sent };
  });

export const confirmSubscription = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(16).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("subscribers")
      .update({ status: "active", confirmed_at: new Date().toISOString() })
      .eq("token", data.token)
      .eq("status", "pending")
      .select("channel")
      .maybeSingle();
    return { ok: !!row, channel: row?.channel ?? null };
  });

export const getSubscriptionStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("subscribers").select("channel,status").eq("token", data.token).maybeSingle();
    return row ? { found: true as const, channel: row.channel, status: row.status } : { found: false as const, channel: null, status: null };
  });

export const unsubscribe = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("subscribers").update({ status: "unsubscribed" }).eq("token", data.token).select("id").maybeSingle();
    return { ok: !!row };
  });

export const getSharedPlan = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().min(4).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("civic_docs").select("data").eq("collection", "plans").eq("data->>shareToken", data.token).maybeSingle();
    return { planJson: row?.data ? JSON.stringify(row.data) : null };
  });

export const getPublicMeta = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ city: z.string().min(1).max(60), collection: z.enum(["posts", "campaigns"]), slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./server-public.server");
    const field = data.collection === "posts" ? "data->>slug" : "id";
    const client = publicClient();
    const { data: city } = await client.from("cities").select("id").eq("slug", data.city).maybeSingle();
    if (!city) return null;
    const { data: row } = await client.from("civic_docs").select("data").eq("city_id", city.id).eq("collection", data.collection).eq(field, data.slug).maybeSingle();
    const d = (row?.data ?? null) as { title?: string; summary?: string; tagline?: string; heroImage?: string } | null;
    return d ? { title: d.title ?? "", description: d.summary ?? d.tagline ?? "" } : null;
  });

export const getCity = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(60) }).parse(d))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./server-public.server");
    const { data: row } = await publicClient().from("cities").select("id,slug,name,config").eq("slug", data.slug.toLowerCase()).maybeSingle();
    return row ? { id: row.id, slug: row.slug, configJson: JSON.stringify(row.config) } : null;
  });

export const listCities = createServerFn({ method: "GET" }).handler(async () => {
  const { publicClient } = await import("./server-public.server");
  const { data } = await publicClient().from("cities").select("slug,name,config").order("name");
  return (data ?? []).map((c) => ({ slug: c.slug, name: c.name, sealUrl: String((c.config as { sealUrl?: string })?.sealUrl ?? "") }));
});
