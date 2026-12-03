import { createClient } from "@supabase/supabase-js";

/**
 * Microsoft Entra ID (Azure AD) staff sign-in through Supabase Auth's "azure" provider.
 * Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then enable the Azure provider
 * in Supabase Auth with your Entra tenant URL (see README → Single sign-on).
 */
export function ssoConfigured(): boolean {
  return Boolean(import.meta.env["VITE_SUPABASE_URL"] && import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
}
export async function signInWithMicrosoft() {
  const supabase = createClient(import.meta.env["VITE_SUPABASE_URL"] as string, import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string);
  return supabase.auth.signInWithOAuth({ provider: "azure", options: { scopes: "email openid profile", redirectTo: `${window.location.origin}/admin` } });
}
