import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import en from "@/i18n/en.json";
import es from "@/i18n/es.json";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { condenseSms } from "./civic-logic";
import * as seed from "./seed";
import type {
  AfterActionReport, Alert, ArchiveEntry, AuditEntry, BrandAsset, Campaign, CivicEvent, FeedbackResponse,
  HoldingStatement, MarketingPlan, MediaContact, Post, PressInquiry, Role, StaffUser, Subscriber,
} from "./types";

const DOC_COLLECTIONS = ["posts", "alerts", "events", "campaigns", "plans", "media", "inquiries", "assets", "holding", "audit", "afterActions"] as const;
type DocCollection = (typeof DOC_COLLECTIONS)[number];

export interface CivicState {
  posts: Post[]; alerts: Alert[]; events: CivicEvent[]; campaigns: Campaign[]; plans: MarketingPlan[];
  archive: ArchiveEntry[]; subscribers: Subscriber[]; feedback: FeedbackResponse[]; media: MediaContact[];
  inquiries: PressInquiry[]; assets: BrandAsset[]; holding: HoldingStatement[]; audit: AuditEntry[];
  afterActions: AfterActionReport[]; lang: "en" | "es";
}

const emptyState = (): CivicState => ({ posts: [], alerts: [], events: [], campaigns: [], plans: [], archive: [], subscribers: [], feedback: [], media: [], inquiries: [], assets: [], holding: [], audit: [], afterActions: [], lang: "en" });
const empty = emptyState();

/** Fill fields older or hand-entered rows may omit. */
export function normalizePost(p: Partial<Post> & Pick<Post, "id" | "title">): Post {
  const summary = p.summary ?? "";
  const link = p.slug ? `oakridge.example.gov/n/${p.slug}` : "";
  return {
    slug: "", body: "", heroImage: "", heroAlt: "", department: "communications", audiences: ["residents"], publishedAt: null,
    updatedAt: p.publishedAt ?? new Date(0).toISOString(), status: "draft", authorId: "", attachments: [],
    sms: condenseSms(p.title, summary, link), emailSubject: p.title,
    social: { x: `${p.title}: ${summary}`.slice(0, 270), facebook: `${p.title}\n\n${summary}`, instagram: `${summary} Link in bio.`, nextdoor: `${p.title}: ${summary}` },
    segments: { neighborhoods: [], topics: [p.department ?? "communications"] }, translations: {}, versions: [],
    ...p, summary,
  } as Post;
}

type ArchiveInput = Omit<ArchiveEntry, "seq" | "prevHash" | "hash" | "retentionYears" | "legalHold"> & { retentionYears?: number };
type Ctx = {
  state: CivicState;
  ready: boolean;
  update: (fn: (s: CivicState) => CivicState) => void;
  user: StaffUser;
  signedIn: boolean;
  isStaff: boolean;
  email: string | null;
  log: (action: string, target: string) => void;
  archive: (e: ArchiveInput) => Promise<void>;
  submitFeedback: (campaignSlug: string, answers: Record<string, string>) => Promise<boolean>;
  reload: () => Promise<void>;
  t: (key: keyof typeof en) => string;
};
const StoreCtx = createContext<Ctx | null>(null);
const dicts = { en, es } as const;
const rank: Record<Role, number> = { drafter: 1, reviewer: 2, publisher: 3 };

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

function toArchive(r: { seq: number; entry_id: string; kind: string; title: string; body: string; department: string; author_id: string; at_text: string | null; at: string; metrics: Json; retention_years: number; legal_hold: boolean; prev_hash: string | null; hash: string | null }): ArchiveEntry {
  const m = (r.metrics ?? {}) as { recipients?: number; opens?: number; clicks?: number };
  return { seq: r.seq, id: r.entry_id, kind: r.kind as ArchiveEntry["kind"], title: r.title, body: r.body, department: r.department as ArchiveEntry["department"], authorId: r.author_id, at: r.at_text ?? r.at, metrics: { recipients: m.recipients ?? 0, opens: m.opens ?? 0, clicks: m.clicks ?? 0 }, retentionYears: r.retention_years, legalHold: r.legal_hold, prevHash: r.prev_hash ?? "", hash: r.hash ?? "" };
}

export function CivicStoreProvider({ children, cityId }: { children: ReactNode; cityId: string }) {
  const [state, setState] = useState<CivicState>(empty);
  const ref = useRef<CivicState>(empty);
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<{ id: string; email: string | null; role: Role | null } | null>(null);
  const archiveQueue = useRef<Promise<void>>(Promise.resolve());

  const commit = (next: CivicState) => { ref.current = next; setState(next); };

  const reload = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser();
    const u = userData.user;
    let role: Role | null = null;
    if (u) {
      const { data: roles } = await supabase.from("city_staff").select("role").eq("user_id", u.id).eq("city_id", cityId);
      role = (roles ?? []).map((r) => r.role as Role).sort((a, b) => rank[b] - rank[a])[0] ?? null;
    }
    setAuth(u ? { id: u.id, email: u.email ?? null, role } : null);
    const [docs, arch, subs, fb] = await Promise.all([
      supabase.from("civic_docs").select("collection,id,data").eq("city_id", cityId),
      supabase.from("archive").select("*").eq("city_id", cityId).order("seq", { ascending: true }).limit(5000),
      role ? supabase.from("subscribers").select("*").eq("city_id", cityId) : Promise.resolve({ data: [] as never[] }),
      role ? supabase.from("feedback").select("*").eq("city_id", cityId) : Promise.resolve({ data: [] as never[] }),
    ]);
    if (docs.error) toast.error("Couldn't load city data. Please refresh.");
    const next: CivicState = { ...emptyState(), lang: ref.current.lang };
    for (const row of docs.data ?? []) {
      const c = row.collection as DocCollection;
      if (!DOC_COLLECTIONS.includes(c)) continue;
      const d = row.data as Record<string, unknown>;
      (next[c] as unknown[]).push(c === "posts" ? normalizePost(d as unknown as Post) : d);
    }
    next.archive = (arch.data ?? []).map(toArchive);
    next.subscribers = (subs.data ?? []).map((s: { id: string; channel: string; contact: string; topics: string[]; zones: string[]; status: string; token: string; created_at: string; consent_text: string; consent_at: string; confirmed_at: string | null }) => ({
      id: s.id, channel: s.channel as Subscriber["channel"], contact: s.contact, topics: s.topics as Subscriber["topics"], zones: s.zones, status: s.status as Subscriber["status"], token: s.token, createdAt: s.created_at,
      consent: { at: s.consent_at, text: s.consent_text, ...(s.confirmed_at ? { confirmedAt: s.confirmed_at } : {}) },
    }));
    next.feedback = (fb.data ?? []).map((f: { id: string; campaign_slug: string; answers: Json; created_at: string }) => ({ id: f.id, campaignSlug: f.campaign_slug, answers: f.answers as Record<string, string>, at: f.created_at }));
    commit(next);
    setReady(true);
  }, [cityId]);

  useEffect(() => {
    const lang = localStorage.getItem("commonwire-lang");
    if (lang === "es" || lang === "en") commit({ ...ref.current, lang });
    void reload();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void reload();
    });
    return () => sub.subscription.unsubscribe();
  }, [reload]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
    localStorage.setItem("commonwire-lang", state.lang);
  }, [state.lang]);

  const persist = useCallback(async (prev: CivicState, next: CivicState) => {
    const upserts: { collection: string; id: string; data: NonNullable<Json>; city_id: string }[] = [];
    const deletes: { collection: string; id: string }[] = [];
    for (const c of DOC_COLLECTIONS) {
      if (prev[c] === next[c]) continue;
      const before = new Map((prev[c] as { id: string }[]).map((d) => [d.id, JSON.stringify(d)]));
      const afterIds = new Set<string>();
      for (const d of next[c] as { id: string }[]) {
        afterIds.add(d.id);
        const json = JSON.stringify(d);
        if (before.get(d.id) !== json) upserts.push({ collection: c, id: d.id, data: JSON.parse(json) as NonNullable<Json>, city_id: cityId });
      }
      for (const id of before.keys()) if (!afterIds.has(id)) deletes.push({ collection: c, id });
    }
    void cityId;
    const archiveUpdates = prev.archive === next.archive ? [] : next.archive.filter((e) => {
      const o = prev.archive.find((x) => x.seq === e.seq);
      return o && (o.legalHold !== e.legalHold || o.retentionYears !== e.retentionYears);
    });
    try {
      if (upserts.length) { const { error } = await supabase.from("civic_docs").upsert(upserts); if (error) throw error; }
      for (const d of deletes) { const { error } = await supabase.from("civic_docs").delete().eq("collection", d.collection).eq("id", d.id); if (error) throw error; }
      for (const e of archiveUpdates) { const { error } = await supabase.from("archive").update({ legal_hold: e.legalHold, retention_years: e.retentionYears }).eq("seq", e.seq); if (error) throw error; }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String((err as { message?: string }).message ?? "");
      toast.error(/only publishers|only PIO/i.test(msg) ? "Your role doesn't allow that step." : "Couldn't save that change. It has been undone.");
      await reload();
    }
  }, [reload, cityId]);

  const value = useMemo<Ctx>(() => {
    const role = auth?.role ?? null;
    const user: StaffUser = { id: auth?.id ?? "guest", name: auth?.email ?? "Guest", role: role ?? "drafter", department: "communications" };
    const update = (fn: (s: CivicState) => CivicState) => {
      const prev = ref.current;
      const next = fn(prev);
      commit(next);
      void persist(prev, next);
    };
    return {
      state, ready, update, user, signedIn: !!auth, isStaff: !!role, email: auth?.email ?? null, reload,
      log: (action, target) => update((s) => ({ ...s, audit: [{ id: newId("au"), at: new Date().toISOString(), actor: user.name, action, target }, ...s.audit] })),
      archive: (e) => {
        const run = archiveQueue.current.then(async () => {
          const { data, error } = await supabase.from("archive").insert({
            city_id: cityId, entry_id: e.id, kind: e.kind, title: e.title, body: e.body, department: e.department, author_id: e.authorId,
            at_text: e.at, metrics: e.metrics as unknown as Json, retention_years: e.retentionYears ?? 5,
          } as never).select("*").single();
          if (error || !data) { toast.error("Couldn't write to the public archive."); return; }
          commit({ ...ref.current, archive: [...ref.current.archive, toArchive(data as never)] });
        });
        archiveQueue.current = run;
        return run;
      },
      submitFeedback: async (campaignSlug, answers) => {
        const { error } = await supabase.from("feedback").insert({ campaign_slug: campaignSlug, answers, city_id: cityId });
        return !error;
      },
      t: (key) => dicts[state.lang][key] ?? en[key],
    };
  }, [state, ready, auth, persist, reload, cityId]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useCivic() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useCivic must be used inside CivicStoreProvider");
  return c;
}
export { seed };
