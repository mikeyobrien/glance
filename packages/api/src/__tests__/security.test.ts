import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../app.js";
import type { Config } from "@glance/contracts";

const API_KEY = "test-api-key-abc123";
const OTHER_KEY = "other-api-key-xyz789";
const SIGNING_SECRET = "test-signing-secret-at-least-16-chars";

function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    apiKey: API_KEY,
    baseUrl: "https://glance.sh",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath: "/tmp",
    signingSecret: SIGNING_SECRET,
    ...overrides,
  };
}

const validBody = {
  content: "Hello, World!",
  contentType: "text",
  ttlSeconds: 3600,
};

// --- Owner-Scoped Access ---

describe("owner-scoped access", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-security-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("denies status for render owned by different key", async () => {
    // Create render with API_KEY
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);
    const id = createRes.body.id;

    // Try status with OTHER_KEY
    const { app: otherApp } = createApp(
      testConfig({ storagePath: dir, apiKey: OTHER_KEY }),
    );
    const res = await request(otherApp)
      .get(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${OTHER_KEY}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("denies revoke for render owned by different key", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);
    const id = createRes.body.id;

    const { app: otherApp } = createApp(
      testConfig({ storagePath: dir, apiKey: OTHER_KEY }),
    );
    const res = await request(otherApp)
      .delete(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${OTHER_KEY}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("allows status for render owned by same key", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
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
  });
});

// --- Private Link Signatures ---

describe("private link signatures", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-security-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("returns sig in URL for private render creation", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, private: true });

    expect(res.status).toBe(201);
    expect(res.body.url).toContain("?sig=");
  });

  it("does not return sig in URL for public render", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.url).not.toContain("?sig=");
  });

  it("denies view of private render without sig", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, private: true });
    const id = createRes.body.id;

    const res = await request(app).get(`/p/${id}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("SIGNATURE_REQUIRED");
  });

  it("denies view of private render with wrong sig", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, private: true });
    const id = createRes.body.id;

    const res = await request(app).get(`/p/${id}?sig=deadbeefcafe`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("INVALID_SIGNATURE");
  });

  it("allows view of private render with valid sig", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, private: true });

    // Extract sig from URL
    const url = new URL(createRes.body.url);
    const sig = url.searchParams.get("sig");

    const id = createRes.body.id;
    const res = await request(app).get(`/p/${id}?sig=${sig}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain("Hello, World!");
  });
});

// --- Burn After Read ---

describe("burn-after-read", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-security-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("serves content on first view", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, burnAfterRead: true });
    const id = createRes.body.id;

    const res = await request(app).get(`/p/${id}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain("Hello, World!");
  });

  it("denies second view after burn", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, burnAfterRead: true });
    const id = createRes.body.id;

    // First view — success
    await request(app).get(`/p/${id}`);

    // Second view — burned
    const res = await request(app).get(`/p/${id}`);
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe("CONSUMED");
  });

  it("stores burnAfterRead flag in metadata", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, burnAfterRead: true });
    const id = createRes.body.id;

    const statusRes = await request(app)
      .get(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(statusRes.body.burnAfterRead).toBe(true);
  });

  it("shows consumedAt in metadata after burn", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }));
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, burnAfterRead: true });
    const id = createRes.body.id;

    // View it (burns)
    await request(app).get(`/p/${id}`);

    const statusRes = await request(app)
      .get(`/v1/renders/${id}`)
      .set("Authorization", `Bearer ${API_KEY}`);

    expect(statusRes.body.consumedAt).toBeTruthy();
  });
});

// --- TTL Config Bounds ---

describe("config-driven TTL bounds", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-security-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("rejects TTL below config minimum", async () => {
    const { app } = createApp(
      testConfig({ storagePath: dir, ttlMinSeconds: 300 }),
    );

    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, ttlSeconds: 120 }); // Below 300

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("TTL_OUT_OF_BOUNDS");
  });

  it("rejects TTL above config maximum", async () => {
    const { app } = createApp(
      testConfig({ storagePath: dir, ttlMaxSeconds: 3600 }),
    );

    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send({ ...validBody, ttlSeconds: 7200 }); // Above 3600

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("TTL_OUT_OF_BOUNDS");
  });
});

// --- Rate Limiting Integration ---

describe("rate limiting integration", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-security-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("returns 429 after exceeding rate limit on writes", async () => {
    // Create app with very low rate limit for testing
    const { app } = createApp(testConfig({ storagePath: dir }), {
      rateLimitWindowMs: 60_000,
      rateLimitMaxRequests: 2,
    });

    // First two should succeed
    for (let i = 0; i < 2; i++) {
      const res = await request(app)
        .post("/v1/renders")
        .set("Authorization", `Bearer ${API_KEY}`)
        .send(validBody);
      expect(res.status).toBe(201);
    }

    // Third should be rate limited
    const res = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });

  it("does not rate limit read endpoints (GET /p/:id)", async () => {
    const { app } = createApp(testConfig({ storagePath: dir }), {
      rateLimitWindowMs: 60_000,
      rateLimitMaxRequests: 2,
    });

    // Create a render
    const createRes = await request(app)
      .post("/v1/renders")
      .set("Authorization", `Bearer ${API_KEY}`)
      .send(validBody);
    const id = createRes.body.id;

    // Many reads should all succeed
    for (let i = 0; i < 5; i++) {
      const res = await request(app).get(`/p/${id}`);
      expect(res.status).toBe(200);
    }
  });
});
