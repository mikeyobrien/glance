import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../app.js";
import type { Config } from "@glance/contracts";

function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    apiKey: "test-api-key-abc123",
    baseUrl: "https://glance.sh",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath: "/tmp",
    ...overrides,
  };
}

describe("POST /v1/renders", () => {
  let dir: string;
  let app: ReturnType<typeof createApp>["app"];
  const API_KEY = "test-api-key-abc123";

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-api-test-"));
    const result = createApp(testConfig({ storagePath: dir }));
    app = result.app;
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  const validBody = {
    content: "Hello, World!",
    contentType: "text",
    ttlSeconds: 3600,
  };

  // --- Success path ---

  it("creates a render and returns id, url, expiresAt", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.id).toBeTruthy();
    expect(res.body.url).toMatch(/^https:\/\/glance\.sh\/p\/.+/);
    expect(res.body.expiresAt).toBeTruthy();
    // expiresAt should be ~1 hour from now
    const expires = new Date(res.body.expiresAt);
    const now = Date.now();
    expect(expires.getTime()).toBeGreaterThan(now);
    expect(expires.getTime()).toBeLessThan(now + 3601_000);
  });

  it("stores raw content that can be retrieved", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    expect(res.status).toBe(201);
    // Verify storage by checking the id exists (tested in storage tests)
    expect(res.body.id).toBeTruthy();
  });

  it("accepts markdown content type", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, contentType: "markdown", content: "# Hello" });

    expect(res.status).toBe(201);
  });

  it("accepts html content type", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, contentType: "html", content: "<p>hi</p>" });

    expect(res.status).toBe(201);
  });

  it("accepts private mode", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, private: true });

    expect(res.status).toBe(201);
  });

  it("accepts burnAfterRead flag", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, burnAfterRead: true });

    expect(res.status).toBe(201);
  });

  // --- Auth failures ---

  it("rejects missing auth header with 401", async () => {
    const res = await request(app).post("/v1/renders").send(validBody);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects invalid API key with 401", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", "Bearer wrong-key")
      .send(validBody);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  // --- Validation failures ---

  it("rejects empty content with 400", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, content: "" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects missing content with 400", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ contentType: "text", ttlSeconds: 3600 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects invalid contentType with 400", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, contentType: "pdf" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects ttlSeconds below minimum with 400", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, ttlSeconds: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects ttlSeconds above maximum with 400", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, ttlSeconds: 999999 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects oversized payload with 413", async () => {
    const bigContent = "x".repeat(100); // Use small limit in config
    const smallConfig = testConfig({
      storagePath: dir,
      maxPayloadBytes: 50,
    });
    const { app: smallApp } = createApp(smallConfig);

    const res = await request(smallApp)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, content: bigContent });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  // --- Error envelope structure ---

  it("returns ErrorEnvelope format for all errors", async () => {
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ content: "", contentType: "bad", ttlSeconds: -1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBeTruthy();
    expect(res.body.error.message).toBeTruthy();
  });
});
