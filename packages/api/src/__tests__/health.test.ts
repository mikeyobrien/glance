import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import request from "supertest";
import { createApp } from "../app.js";
import type { Config } from "@glance/contracts";

function testConfig(storagePath: string): Config {
  return {
    apiKey: "test-key-health",
    baseUrl: "http://localhost:3000",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath,
  };
}

describe("health endpoint", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "glance-health-"));
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("GET /health returns 200 with status ok", async () => {
    const { app } = createApp(testConfig(tmpDir));
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /health includes uptime and timestamp", async () => {
    const { app } = createApp(testConfig(tmpDir));
    const res = await request(app).get("/health");
    expect(res.body.uptime).toBeTypeOf("number");
    expect(res.body.timestamp).toBeTypeOf("string");
    // timestamp should be valid ISO
    expect(() => new Date(res.body.timestamp)).not.toThrow();
  });
});
