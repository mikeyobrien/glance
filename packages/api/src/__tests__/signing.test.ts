import { describe, it, expect } from "vitest";
import { createSignature, verifySignature, deriveSigningSecret } from "../signing.js";

describe("signing", () => {
  const secret = "test-signing-secret-at-least-16";

  describe("createSignature", () => {
    it("returns a hex string", () => {
      const sig = createSignature(secret, "render-id-123");
      expect(sig).toMatch(/^[0-9a-f]+$/);
    });

    it("returns consistent output for same inputs", () => {
      const sig1 = createSignature(secret, "same-id");
      const sig2 = createSignature(secret, "same-id");
      expect(sig1).toBe(sig2);
    });

    it("returns different output for different ids", () => {
      const sig1 = createSignature(secret, "id-a");
      const sig2 = createSignature(secret, "id-b");
      expect(sig1).not.toBe(sig2);
    });

    it("returns different output for different secrets", () => {
      const sig1 = createSignature("secret-aaaaaaaaaaaa", "same-id");
      const sig2 = createSignature("secret-bbbbbbbbbbbb", "same-id");
      expect(sig1).not.toBe(sig2);
    });
  });

  describe("verifySignature", () => {
    it("returns true for valid signature", () => {
      const sig = createSignature(secret, "test-id");
      expect(verifySignature(secret, "test-id", sig)).toBe(true);
    });

    it("returns false for wrong signature", () => {
      expect(verifySignature(secret, "test-id", "deadbeef")).toBe(false);
    });

    it("returns false for wrong id", () => {
      const sig = createSignature(secret, "correct-id");
      expect(verifySignature(secret, "wrong-id", sig)).toBe(false);
    });

    it("returns false for empty signature", () => {
      expect(verifySignature(secret, "test-id", "")).toBe(false);
    });

    it("returns false for non-hex signature", () => {
      expect(verifySignature(secret, "test-id", "not-hex!@#$")).toBe(false);
    });
  });

  describe("deriveSigningSecret", () => {
    it("returns a string of sufficient length", () => {
      const derived = deriveSigningSecret("my-api-key-12345");
      expect(derived.length).toBeGreaterThanOrEqual(32);
    });

    it("is deterministic", () => {
      const a = deriveSigningSecret("key");
      const b = deriveSigningSecret("key");
      expect(a).toBe(b);
    });

    it("is different for different keys", () => {
      const a = deriveSigningSecret("key-1");
      const b = deriveSigningSecret("key-2");
      expect(a).not.toBe(b);
    });
  });
});
