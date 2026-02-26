import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import request from "supertest";
import { createApp } from "../app.js";
import type { Config } from "@glance/contracts";

function testConfig(storagePath: string): Config {
  return {
    apiKey: "test-key-logger",
    baseUrl: "http://localhost:3000",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath,
  };
}

describe("request logger middleware", () => {
  let tmpDir: string;
  let consoleSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "glance-logger-"));
    consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    consoleSpy.mockRestore();
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("logs request method, path, status, and duration", async () => {
    const { app } = createApp(testConfig(tmpDir));
    await request(app).get("/health");

    expect(consoleSpy).toHaveBeenCalled();
    const logLine = consoleSpy.mock.calls.find((call: unknown[]) => {
      const msg = String(call[0]);
      return msg.includes('"method":"GET"') && msg.includes("/health");
    });
    expect(logLine).toBeDefined();

    const parsed = JSON.parse(String(logLine![0]));
    expect(parsed.method).toBe("GET");
    expect(parsed.path).toBe("/health");
    expect(parsed.status).toBe(200);
    expect(parsed.durationMs).toBeTypeOf("number");
    expect(parsed.timestamp).toBeTypeOf("string");
  });

  it("logs error responses", async () => {
    const { app } = createApp(testConfig(tmpDir));
    await request(app).get("/p/nonexistent");

    const logLine = consoleSpy.mock.calls.find((call: unknown[]) => {
      const msg = String(call[0]);
      return msg.includes("/p/nonexistent");
    });
    expect(logLine).toBeDefined();

    const parsed = JSON.parse(String(logLine![0]));
    expect(parsed.status).toBe(404);
  });

  it("logs authenticated API requests", async () => {
    const { app } = createApp(testConfig(tmpDir));
    await request(app)
      .post("/v1/renders")
      .set("Authorization", "Bearer test-key-logger")
      .send({
        content: "hello",
        contentType: "text",
        ttlSeconds: 3600,
      });

    const logLine = consoleSpy.mock.calls.find((call: unknown[]) => {
      const msg = String(call[0]);
      return msg.includes("/v1/renders") && msg.includes('"method":"POST"');
    });
    expect(logLine).toBeDefined();

    const parsed = JSON.parse(String(logLine![0]));
    expect(parsed.status).toBe(201);
  });
});
