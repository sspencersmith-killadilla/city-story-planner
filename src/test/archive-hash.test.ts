import { describe, expect, it } from "vitest";
import { sha256 } from "@/lib/sha256";
import { entryPayload, GENESIS } from "@/lib/civic-logic";

describe("archive hash format", () => {
  it("matches the database's pipe-joined SHA-256 payload", () => {
    const e = { seq: 1, id: "x", kind: "post" as const, title: "T", body: "B", department: "parks" as const, authorId: "a", at: "2026-06-02T15:00:00Z", metrics: { recipients: 5, opens: 0, clicks: 0 }, retentionYears: 5, legalHold: false, prevHash: GENESIS };
    expect(entryPayload(e)).toBe(`1|x|post|T|B|parks|a|2026-06-02T15:00:00Z|5|${GENESIS}`);
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
