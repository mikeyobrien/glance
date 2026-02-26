import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { loadConfig, ConfigSchema, type Config } from "../config.js";

describe("ConfigSchema", () => {
  it("validates a complete config", () => {
    const input = {
      apiKey: "glance_sk_test_abc123",
      maxPayloadBytes: 2_097_152,
      ttlMinSeconds: 60,
      ttlMaxSeconds: 604_800,
      baseUrl: "https://glance.sh",
      port: 3000,
      storagePath: "/tmp/glance-data",
    };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("applies defaults for optional fields", () => {
    const input = {
      apiKey: "glance_sk_test_abc123",
      baseUrl: "https://glance.sh",
    };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.maxPayloadBytes).toBe(2_097_152);
      expect(result.data.ttlMinSeconds).toBe(60);
      expect(result.data.ttlMaxSeconds).toBe(604_800);
      expect(result.data.port).toBe(3000);
      expect(result.data.storagePath).toBe("./data");
    }
  });

  it("rejects missing apiKey", () => {
    const input = { baseUrl: "https://glance.sh" };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects missing baseUrl", () => {
    const input = { apiKey: "glance_sk_test_abc123" };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects non-URL baseUrl", () => {
    const input = {
      apiKey: "glance_sk_test_abc123",
      baseUrl: "not-a-url",
    };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects maxPayloadBytes below 1024", () => {
    const input = {
      apiKey: "glance_sk_test_abc123",
      baseUrl: "https://glance.sh",
      maxPayloadBytes: 100,
    };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects port out of range", () => {
    const input = {
      apiKey: "glance_sk_test_abc123",
      baseUrl: "https://glance.sh",
      port: 99999,
    };
    const result = ConfigSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("loadConfig", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Clear all GLANCE_ env vars
    for (const key of Object.keys(process.env)) {
      if (key.startsWith("GLANCE_")) {
        delete process.env[key];
      }
    }
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("loads config from environment variables", () => {
    process.env.GLANCE_API_KEY = "glance_sk_test_fromenv";
    process.env.GLANCE_BASE_URL = "https://example.com";
    process.env.GLANCE_PORT = "8080";

    const config = loadConfig();
    expect(config.apiKey).toBe("glance_sk_test_fromenv");
    expect(config.baseUrl).toBe("https://example.com");
    expect(config.port).toBe(8080);
  });

  it("throws with clear message when GLANCE_API_KEY is missing", () => {
    process.env.GLANCE_BASE_URL = "https://example.com";

    expect(() => loadConfig()).toThrow(/GLANCE_API_KEY/);
  });

  it("throws with clear message when GLANCE_BASE_URL is missing", () => {
    process.env.GLANCE_API_KEY = "glance_sk_test_abc";

    expect(() => loadConfig()).toThrow(/GLANCE_BASE_URL/);
  });

  it("throws with clear message when GLANCE_PORT is invalid", () => {
    process.env.GLANCE_API_KEY = "glance_sk_test_abc";
    process.env.GLANCE_BASE_URL = "https://example.com";
    process.env.GLANCE_PORT = "notanumber";

    expect(() => loadConfig()).toThrow(/GLANCE_PORT/);
  });

  it("uses defaults for optional env vars", () => {
    process.env.GLANCE_API_KEY = "glance_sk_test_abc";
    process.env.GLANCE_BASE_URL = "https://example.com";

    const config = loadConfig();
    expect(config.maxPayloadBytes).toBe(2_097_152);
    expect(config.ttlMinSeconds).toBe(60);
    expect(config.ttlMaxSeconds).toBe(604_800);
    expect(config.port).toBe(3000);
  });

  it("parses numeric env vars correctly", () => {
    process.env.GLANCE_API_KEY = "glance_sk_test_abc";
    process.env.GLANCE_BASE_URL = "https://example.com";
    process.env.GLANCE_MAX_PAYLOAD_BYTES = "1048576";
    process.env.GLANCE_TTL_MIN_SECONDS = "120";
    process.env.GLANCE_TTL_MAX_SECONDS = "86400";

    const config = loadConfig();
    expect(config.maxPayloadBytes).toBe(1_048_576);
    expect(config.ttlMinSeconds).toBe(120);
    expect(config.ttlMaxSeconds).toBe(86_400);
  });
});
