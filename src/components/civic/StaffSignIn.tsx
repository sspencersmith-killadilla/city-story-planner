import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export function StaffSignIn({ redirectPath = "/", title = "Staff sign-in", intro = "City staff only. Residents don't need an account." }: { redirectPath?: string; title?: string; intro?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const microsoft = async () => {
    const r = await lovable.auth.signInWithOAuth("microsoft", { redirect_uri: window.location.origin + redirectPath });
    if (r.error) toast.error("Microsoft sign-in didn't complete. Please try again.");
    else if (!r.redirected) window.location.assign(redirectPath);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("That email and password don't match an account.");
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}${redirectPath}` } });
      if (error) setMsg(error.message.includes("Password") ? "Choose a stronger password (at least 8 characters)." : "We couldn't create that account.");
      else if (!data.session) setMsg("Check your email and click the confirmation link to finish creating your account.");
    }
    setBusy(false);
  };
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{intro}</p>
      <Button type="button" variant="outline" className="mt-6 h-11 w-full" onClick={microsoft}>
        <svg aria-hidden="true" viewBox="0 0 21 21" className="size-4"><path fill="#f25022" d="M1 1h9v9H1z" /><path fill="#7fba00" d="M11 1h9v9h-9z" /><path fill="#00a4ef" d="M1 11h9v9H1z" /><path fill="#ffb900" d="M11 11h9v9h-9z" /></svg>
        Continue with Microsoft
      </Button>
      <p className="my-4 text-center text-sm text-muted-foreground">or use email</p>
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="si-email">Work email</Label><Input id="si-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="si-pass">Password</Label><Input id="si-pass" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {msg && <p role="alert" className="text-sm font-medium text-foreground">{msg}</p>}
        <Button type="submit" className="h-11 w-full" disabled={busy}>{mode === "signin" ? "Sign in" : "Create staff account"}</Button>
      </form>
      <button type="button" className="mt-4 text-sm text-primary underline" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(""); }}>
        {mode === "signin" ? "New staff member? Create an account" : "Already have an account? Sign in"}
      </button>
      <p className="mt-4 text-xs text-muted-foreground">Creating an account doesn't give access to any city. A city's Publisher adds you to their staff, or you can register a new city.</p>
    </div>
  );
}
