import { sha256 } from "./sha256";
import type { ArchiveEntry, CivicEvent } from "./types";

/* ---------- Plain-language & accessibility linter ---------- */
export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Flesch–Kincaid grade level. */
export function gradeLevel(text: string): number {
  const clean = text.replace(/https?:\/\/\S+/g, "").trim();
  const words = clean.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  if (words.length === 0) return 0;
  const sentences = Math.max(1, clean.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length);
  const syllables = words.reduce((n, w) => n + countSyllables(w), 0);
  const g = 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
  return Math.max(0, Math.round(g * 10) / 10);
}

export interface LintIssue { level: "error" | "warning" | "ok"; rule: string; message: string }

export function extractLinks(text: string): string[] {
  const md = [...text.matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1] ?? "");
  const bare = [...text.matchAll(/(?<!\()\bhttps?:\/\/[^\s)]+/g)].map((m) => m[0]);
  return [...new Set([...md, ...bare])];
}

export function isValidLink(url: string): boolean {
  if (!url.trim()) return false;
  if (url.startsWith("/")) return !/\s/.test(url);
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.includes(".");
  } catch {
    return false;
  }
}

export function lintContent(input: { title: string; summary: string; body: string; heroImage: string; heroAlt: string }): LintIssue[] {
  const issues: LintIssue[] = [];
  const text = `${input.title}. ${input.summary} ${input.body}`;
  const grade = gradeLevel(`${input.summary} ${input.body}`);
  if (grade > 12) issues.push({ level: "error", rule: "grade", message: `Reading grade ${grade}. Must be 12 or lower to publish; aim for grade 6–8.` });
  else if (grade > 8) issues.push({ level: "warning", rule: "grade", message: `Reading grade ${grade}. Aim for grade 6–8: use shorter sentences and simpler words.` });
  else issues.push({ level: "ok", rule: "grade", message: `Reading grade ${grade}. Within the grade 6–8 target.` });

  if (input.heroImage && !input.heroAlt.trim()) issues.push({ level: "error", rule: "alt", message: "The hero image needs alt text." });
  const mdImgs = [...input.body.matchAll(/!\[([^\]]*)\]\(/g)];
  if (mdImgs.some((m) => !(m[1] ?? "").trim())) issues.push({ level: "error", rule: "alt", message: "An image in the article has no alt text." });
  if (!issues.some((i) => i.rule === "alt")) issues.push({ level: "ok", rule: "alt", message: "All images have alt text." });

  const bad = extractLinks(text).filter((l) => !isValidLink(l));
  if (bad.length) issues.push({ level: "error", rule: "links", message: `Broken or insecure link${bad.length > 1 ? "s" : ""}: ${bad.join(", ")}` });
  else issues.push({ level: "ok", rule: "links", message: "All links look valid (https)." });

  if (/click here/i.test(text)) issues.push({ level: "warning", rule: "link-text", message: "Avoid “click here”; describe where the link goes." });
  if (input.title.length > 90) issues.push({ level: "warning", rule: "title", message: "Headline is long; keep it under 90 characters." });
  return issues;
}

export const canPublish = (issues: LintIssue[]) => !issues.some((i) => i.level === "error");

/* ---------- SMS condensing ---------- */
export function condenseSms(title: string, summary: string, link: string, prefix = ""): string {
  const tail = link ? ` ${link}` : "";
  const base = `${prefix}${title.trim()}: ${summary.trim()}`.replace(/\s+/g, " ");
  const max = 160 - tail.length;
  if (base.length <= max) return base + tail;
  const cut = base.slice(0, max - 1);
  const atWord = cut.lastIndexOf(" ") > max * 0.6 ? cut.slice(0, cut.lastIndexOf(" ")) : cut;
  return `${atWord}…${tail}`;
}

/* ---------- Archive hash chain ---------- */
export const GENESIS = "0".repeat(64);
type Unhashed = Omit<ArchiveEntry, "hash" | "prevHash" | "seq">;
/** Must match the database trigger public.archive_guard(): concat_ws('|', ...) then SHA-256. */
export function entryPayload(e: Omit<ArchiveEntry, "hash">): string {
  return [e.seq, e.id, e.kind, e.title, e.body, e.department, e.authorId, e.at, e.metrics.recipients, e.prevHash].join("|");
}
export function appendArchive(chain: ArchiveEntry[], entry: Unhashed): ArchiveEntry[] {
  const last = chain[chain.length - 1];
  const withPrev = { ...entry, seq: (last?.seq ?? 0) + 1, prevHash: last?.hash ?? GENESIS };
  return [...chain, { ...withPrev, hash: sha256(entryPayload(withPrev)) }];
}
/** Returns the seq of the first tampered entry, or null if the chain is intact. */
export function verifyChain(chain: ArchiveEntry[]): number | null {
  let prev = GENESIS;
  for (const e of chain) {
    if (e.prevHash !== prev || sha256(entryPayload(e)) !== e.hash) return e.seq;
    prev = e.hash;
  }
  return null;
}
export function isPastRetention(e: ArchiveEntry, now: Date): boolean {
  if (e.legalHold) return false;
  const until = new Date(e.at);
  until.setFullYear(until.getFullYear() + e.retentionYears);
  return now > until;
}

/* ---------- Calendar export ---------- */
const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
export function toIcs(ev: CivicEvent, cityName: string): string {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//CivicPulse//${cityName}//EN`, "BEGIN:VEVENT",
    `UID:${ev.id}@civicpulse`, `DTSTAMP:${icsDate(ev.start)}`, `DTSTART:${icsDate(ev.start)}`, `DTEND:${icsDate(ev.end)}`,
    `SUMMARY:${icsEscape(ev.title)}`, `LOCATION:${icsEscape(ev.location)}`, `DESCRIPTION:${icsEscape(ev.description)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/* ---------- CSV ---------- */
export function toCsv(rows: Record<string, string | number | boolean>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]!);
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
