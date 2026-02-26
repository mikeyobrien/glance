import { describe, it, expect } from "vitest";
import { generateId } from "../id.js";

describe("generateId", () => {
  it("returns a non-empty string", () => {
    const id = generateId();
    expect(id).toBeTruthy();
    expect(typeof id).toBe("string");
  });

  it("is URL-safe (no +, /, or = characters)", () => {
    // Generate many to increase confidence
    for (let i = 0; i < 100; i++) {
      const id = generateId();
      expect(id).not.toMatch(/[+/=]/);
    }
  });

  it("has sufficient length for 128-bit entropy (>=22 base64url chars)", () => {
    const id = generateId();
    // 16 bytes = 128 bits → base64url = 22 chars (no padding)
    expect(id.length).toBeGreaterThanOrEqual(22);
  });

  it("produces unique values", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => generateId()));
    expect(ids.size).toBe(1000);
  });
});
