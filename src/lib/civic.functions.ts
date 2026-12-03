import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const departmentIds = ["parks", "public-works", "council", "public-safety", "economic-dev", "communications"] as const;

export const subscribe = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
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
      .insert({ channel: data.channel, contact: data.contact, topics: data.topics, zones: data.zones, consent_text: data.consentText, status: "pending" })
      .select("token")
      .single();
    if (error || !row) {
      console.error("subscribe failed", error);
      return { ok: false as const, token: null };
    }
    // Delivery of the confirmation message happens through the configured provider adapter (src/lib/delivery).
    return { ok: true as const, token: row.token };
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

async function assertPublisher(supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "publisher" }) => PromiseLike<{ data: boolean | null }> }, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "publisher" });
  if (!data) throw new Error("Only publishers can manage staff roles");
}

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertPublisher(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const { data: users } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
    return (users?.users ?? []).map((u) => ({ id: u.id, email: u.email ?? "", roles: (roles ?? []).filter((r) => r.user_id === u.id).map((r) => r.role) }));
  });

export const setStaffRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), role: z.enum(["drafter", "reviewer", "publisher"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertPublisher(context.supabase, context.userId);
    if (data.userId === context.userId && data.role !== "publisher") throw new Error("You can't remove your own publisher role");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId);
    const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: data.userId, role: data.role });
    if (error) throw new Error("Could not update role");
    return { ok: true };
  });

export const getPublicMeta = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ collection: z.enum(["posts", "campaigns"]), slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./server-public.server");
    const field = data.collection === "posts" ? "data->>slug" : "id";
    const { data: row } = await publicClient().from("civic_docs").select("data").eq("collection", data.collection).eq(field, data.slug).maybeSingle();
    const d = (row?.data ?? null) as { title?: string; summary?: string; tagline?: string; heroImage?: string } | null;
    return d ? { title: d.title ?? "", description: d.summary ?? d.tagline ?? "" } : null;
  });
