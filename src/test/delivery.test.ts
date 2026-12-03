import { describe, expect, it } from "vitest";
import { decryptJson, encryptJson } from "@/lib/delivery/crypto.server";
import { isDemoEmail } from "@/lib/demo.server";

describe("provider credentials", () => {
  it("are stored encrypted and decrypt back only with the key", async () => {
    process.env["PROVIDER_CREDENTIALS_KEY"] = "test-key-1";
    const blob = await encryptJson({ apiKey: "SG.secret-value" });
    expect(blob).not.toContain("secret-value");
    expect(await decryptJson(blob)).toEqual({ apiKey: "SG.secret-value" });
    process.env["PROVIDER_CREDENTIALS_KEY"] = "other-key";
    await expect(decryptJson(blob)).rejects.toThrow();
  });
});

describe("demo accounts", () => {
  it("are recognised so settings stay locked for them", () => {
    expect(isDemoEmail("publisher@demo.commonwire.org")).toBe(true);
    expect(isDemoEmail("pio@springfield.gov")).toBe(false);
  });
});
