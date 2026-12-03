import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const DEMO_CITY_ID = "00000000-0000-0000-0000-00000000a001";

/** Signs the visitor in as a shared demo staff account on the sample city. */
export const startDemo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ role: z.enum(["drafter", "reviewer", "publisher"]) }).parse(d))
  .handler(async ({ data }) => {
    const password = process.env["DEMO_USER_PASSWORD"];
    if (!password) throw new Error("Demo is not configured");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { isDemoEmail, demoEmail } = await import("./demo.server");
    const email = demoEmail(data.role);
    const names = { drafter: "Dana Drafter (demo)", reviewer: "Rory Reviewer (demo)", publisher: "Pat Publisher (demo)" };
    // Sign in with a separate non-persistent client so the admin client keeps its service role.
    const { publicClient } = await import("./server-public.server");
    const authClient = publicClient();
    let { data: signIn, error } = await authClient.auth.signInWithPassword({ email, password });
    if (error) {
      const created = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: names[data.role] } });
      if (created.error) console.error("[demo] createUser", created.error.message);
      if (created.error && !created.error.message.toLowerCase().includes("already")) throw new Error("Couldn't start the demo");
      ({ data: signIn, error } = await authClient.auth.signInWithPassword({ email, password }));
      if (error) console.error("[demo] signIn", error.message);
      if (error || !signIn.session) throw new Error("Couldn't start the demo");
    }
    const uid = signIn.user!.id;
    if (!isDemoEmail(signIn.user!.email)) throw new Error("Unexpected account");
    const { error: staffErr } = await supabaseAdmin.from("city_staff").upsert({ city_id: DEMO_CITY_ID, user_id: uid, role: data.role }, { onConflict: "city_id,user_id" });
    if (staffErr) console.error("[demo] staff", staffErr.message);
    if (staffErr) throw new Error("Couldn't start the demo");
    return { access_token: signIn.session!.access_token, refresh_token: signIn.session!.refresh_token };
  });
