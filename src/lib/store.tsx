import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import en from "@/i18n/en.json";
import es from "@/i18n/es.json";
import { appendArchive } from "./civic-logic";
import * as seed from "./seed";
import type {
  AfterActionReport, Alert, ArchiveEntry, AuditEntry, BrandAsset, Campaign, CivicEvent, FeedbackResponse,
  HoldingStatement, MarketingPlan, MediaContact, Post, PressInquiry, StaffUser, Subscriber,
} from "./types";

export interface CivicState {
  posts: Post[]; alerts: Alert[]; events: CivicEvent[]; campaigns: Campaign[]; plans: MarketingPlan[];
  archive: ArchiveEntry[]; subscribers: Subscriber[]; feedback: FeedbackResponse[]; media: MediaContact[];
  inquiries: PressInquiry[]; assets: BrandAsset[]; holding: HoldingStatement[]; audit: AuditEntry[];
  afterActions: AfterActionReport[]; currentUserId: string; lang: "en" | "es";
}

export function initialState(): CivicState {
  return {
    posts: seed.seedPosts, alerts: seed.seedAlerts, events: seed.seedEvents, campaigns: seed.seedCampaigns, plans: seed.seedPlans,
    archive: seed.buildArchive(), subscribers: seed.seedSubscribers, feedback: seed.seedFeedback, media: seed.seedMedia,
    inquiries: seed.seedInquiries, assets: seed.seedAssets, holding: seed.seedHolding, audit: seed.seedAudit, afterActions: [],
    currentUserId: "u-publisher", lang: "en",
  };
}

const KEY = "civicpulse-demo-v1";
type Ctx = {
  state: CivicState;
  update: (fn: (s: CivicState) => CivicState) => void;
  user: StaffUser;
  log: (action: string, target: string) => void;
  archive: (e: Omit<ArchiveEntry, "seq" | "prevHash" | "hash" | "retentionYears" | "legalHold"> & { retentionYears?: number }) => void;
  t: (key: keyof typeof en) => string;
  reset: () => void;
};
const StoreCtx = createContext<Ctx | null>(null);
const dicts = { en, es } as const;

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function CivicStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CivicState>(initialState);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initialState(), ...(JSON.parse(raw) as Partial<CivicState>) });
    } catch { /* ignore corrupt demo state */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(state));
    document.documentElement.lang = state.lang;
  }, [state, loaded]);

  const value = useMemo<Ctx>(() => {
    const user = seed.staff.find((u) => u.id === state.currentUserId) ?? seed.staff[0]!;
    const update = (fn: (s: CivicState) => CivicState) => setState(fn);
    return {
      state, update, user,
      log: (action, target) => update((s) => ({ ...s, audit: [{ id: newId("au"), at: new Date().toISOString(), actor: user.name, action, target }, ...s.audit] })),
      archive: (e) => update((s) => ({ ...s, archive: appendArchive(s.archive, { retentionYears: 5, legalHold: false, ...e }) })),
      t: (key) => dicts[state.lang][key] ?? en[key],
      reset: () => { localStorage.removeItem(KEY); setState(initialState()); },
    };
  }, [state]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useCivic() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useCivic must be used inside CivicStoreProvider");
  return c;
}
export { seed };
