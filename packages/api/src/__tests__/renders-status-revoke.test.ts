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

const API_KEY = "test-api-key-abc123";
const validBody = {
  content: "Hello, World!",
  contentType: "text",
  ttlSeconds: 3600,
};

describe("GET /v1/renders/:id (status)", () => {
  let dir: string;
  let app: ReturnType<typeof createApp>["app"];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-api-test-"));
    const result = createApp(testConfig({ storagePath: dir }));
    app = result.app;
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("returns metadata for existing render", async () => {
    // Create a render first
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    const id = createRes.body.id;

    const res = await request(app)
      .get(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.contentType).toBe("text");
    expect(res.body.mode).toBe("public");
    expect(res.body.sizeBytes).toBeGreaterThan(0);
    expect(res.body.revokedAt).toBeNull();
  });

  it("returns 404 for missing render", async () => {
    const res = await request(app)
      .get("/v1/renders/nonexistent")
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("requires auth", async () => {
    const res = await request(app).get("/v1/renders/any-id");
    expect(res.status).toBe(401);
  });
});

describe("DELETE /v1/renders/:id (revoke)", () => {
  let dir: string;
  let app: ReturnType<typeof createApp>["app"];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-api-test-"));
    const result = createApp(testConfig({ storagePath: dir }));
    app = result.app;
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("revokes an existing render", async () => {
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    const id = createRes.body.id;

    const res = await request(app)
      .delete(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.revokedAt).toBeTruthy();
  });

  it("returns 404 for missing render", async () => {
    const res = await request(app)
      .delete("/v1/renders/nonexistent")
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 410 for already-revoked render", async () => {
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    const id = createRes.body.id;

    // Revoke once
    await request(app)
      .delete(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    // Revoke again
    const res = await request(app)
      .delete(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe("ALREADY_REVOKED");
  });

  it("makes render inaccessible via public view", async () => {
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    const id = createRes.body.id;

    // Revoke
    await request(app)
      .delete(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    // Try to view
    const viewRes = await request(app).get(`/p/${id}`);
    expect(viewRes.status).toBe(410);
    expect(viewRes.body.error.code).toBe("REVOKED");
  });

  it("requires auth", async () => {
    const res = await request(app).delete("/v1/renders/any-id");
    expect(res.status).toBe(401);
  });
});
