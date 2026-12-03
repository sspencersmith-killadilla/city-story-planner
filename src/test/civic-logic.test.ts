import { describe, expect, it } from "vitest";
import { appendArchive, canPublish, condenseSms, gradeLevel, isPastRetention, lintContent, toIcs, verifyChain } from "@/lib/civic-logic";
import type { ArchiveEntry } from "@/lib/types";

const base = { kind: "post" as const, title: "T", body: "B", department: "parks" as const, authorId: "u1", at: "2026-06-01T12:00:00Z", metrics: { recipients: 1, opens: 0, clicks: 0 }, retentionYears: 2, legalHold: false };

describe("plain language linter", () => {
  it("rates simple text below grade 8 and complex text higher", () => {
    expect(gradeLevel("The pool opens today. Bring a towel. It is free.")).toBeLessThan(8);
    expect(gradeLevel("Comprehensive infrastructural rehabilitation necessitates substantial intergovernmental coordination and appropriation.")).toBeGreaterThan(12);
  });
  it("blocks publication for missing alt text", () => {
    const issues = lintContent({ title: "Hi", summary: "Short.", body: "Easy words.", heroImage: "https://x.org/a.jpg", heroAlt: "" });
    expect(canPublish(issues)).toBe(false);
  });
  it("blocks publication for broken or insecure links", () => {
    expect(canPublish(lintContent({ title: "Hi", summary: "See http://bad.example.", body: "Ok.", heroImage: "", heroAlt: "" }))).toBe(false);
    expect(canPublish(lintContent({ title: "Hi", summary: "See https://good.example.gov now.", body: "Ok.", heroImage: "", heroAlt: "" }))).toBe(true);
  });
});

describe("SMS condensing", () => {
  it("never exceeds 160 characters and keeps the link", () => {
    const s = condenseSms("Road closure", "A".repeat(300), "https://oak.gov/n/1");
    expect(s.length).toBeLessThanOrEqual(160);
    expect(s.endsWith("https://oak.gov/n/1")).toBe(true);
  });
});

describe("archive hash chain", () => {
  it("verifies an intact chain and detects tampering", () => {
    let chain: ArchiveEntry[] = [];
    chain = appendArchive(chain, { ...base, id: "1" });
    chain = appendArchive(chain, { ...base, id: "2", title: "Second" } as never);
    expect(verifyChain(chain)).toBeNull();
    const tampered = chain.map((e) => (e.seq === 1 ? { ...e, body: "edited" } : e));
    expect(verifyChain(tampered)).toBe(1);
  });
  it("legal holds override retention", () => {
    const [e] = appendArchive([], { ...base, id: "1" });
    expect(isPastRetention(e!, new Date("2030-01-01"))).toBe(true);
    expect(isPastRetention({ ...e!, legalHold: true }, new Date("2030-01-01"))).toBe(false);
  });
});

describe("ics export", () => {
  it("produces a VEVENT with escaped fields", () => {
    const ics = toIcs({ id: "e1", title: "Town Hall, Budget", start: "2026-12-10T00:00:00Z", end: "2026-12-10T02:00:00Z", location: "City Hall", department: "council", description: "Talk" }, "Oakridge");
    expect(ics).toContain("SUMMARY:Town Hall\\, Budget");
    expect(ics).toContain("DTSTART:20261210T000000Z");
  });
});
