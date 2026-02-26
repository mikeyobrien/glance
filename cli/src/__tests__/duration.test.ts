import { describe, it, expect } from "vitest";
import { parseDuration } from "../duration.js";

describe("parseDuration", () => {
  it("parses seconds", () => {
    expect(parseDuration("120s")).toBe(120);
  });

  it("parses minutes", () => {
    expect(parseDuration("30m")).toBe(1800);
  });

  it("parses hours", () => {
    expect(parseDuration("24h")).toBe(86400);
  });

  it("parses days", () => {
    expect(parseDuration("7d")).toBe(604800);
  });

  it("parses plain number as seconds", () => {
    expect(parseDuration("3600")).toBe(3600);
  });

  it("throws on invalid format", () => {
    expect(() => parseDuration("abc")).toThrow("Invalid duration");
  });

  it("throws on zero", () => {
    expect(() => parseDuration("0s")).toThrow("Duration must be positive");
  });

  it("throws on negative", () => {
    expect(() => parseDuration("-1h")).toThrow("Invalid duration");
  });
});
