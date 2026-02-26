import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import request from "supertest";
import { createApp } from "../app.js";
import { createCleanupJob } from "../cleanup.js";
import type { Config } from "@glance/contracts";

function testConfig(storagePath: string): Config {
  return {
    apiKey: "smoke-test-key",
    baseUrl: "http://localhost:3000",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath,
  };
}

describe("E2E smoke test: create → view → revoke lifecycle", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "glance-smoke-"));
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("full lifecycle: create → view → status → revoke → view fails", async () => {
    const config = testConfig(tmpDir);
    const { app, store } = createApp(config);
    const auth = { Authorization: "Bearer smoke-test-key" };

    // --- Step 1: Create a render ---
    const createRes = await request(app)
      .post("/v1/renders")
      .set(auth)
      .send({
        content: "# Hello Smoke Test\nThis is a lifecycle test.",
        contentType: "markdown",
        ttlSeconds: 3600,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBeTruthy();
    expect(createRes.body.url).toContain("/p/");
    expect(createRes.body.expiresAt).toBeTruthy();

    const { id, url } = createRes.body;
    const viewPath = new URL(url).pathname;

    // --- Step 2: View the rendered page ---
    const viewRes = await request(app).get(viewPath);
    expect(viewRes.status).toBe(200);
    expect(viewRes.headers["content-type"]).toContain("text/html");
    expect(viewRes.text).toContain("Hello Smoke Test");

    // --- Step 3: Check status (authenticated) ---
    const statusRes = await request(app)
      .get(`/v1/renders/${id}`)
      .set(auth);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.id).toBe(id);
    expect(statusRes.body.revokedAt).toBeNull();

    // --- Step 4: Revoke the render ---
    const revokeRes = await request(app)
      .delete(`/v1/renders/${id}`)
      .set(auth);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.revokedAt).toBeTruthy();

    // --- Step 5: View after revoke fails with 410 ---
    const viewAfterRevoke = await request(app).get(viewPath);
    expect(viewAfterRevoke.status).toBe(410);
    expect(viewAfterRevoke.body.error.code).toBe("REVOKED");
  });

  it("lifecycle with burn-after-read: create → view once → second view fails", async () => {
    const config = testConfig(tmpDir);
    const { app } = createApp(config);
    const auth = { Authorization: "Bearer smoke-test-key" };

    // Create with burnAfterRead
    const createRes = await request(app)
      .post("/v1/renders")
      .set(auth)
      .send({
        content: "Secret message — eyes only",
        contentType: "text",
        ttlSeconds: 3600,
        burnAfterRead: true,
      });

    expect(createRes.status).toBe(201);
    const viewPath = new URL(createRes.body.url).pathname;

    // First view succeeds
    const view1 = await request(app).get(viewPath);
    expect(view1.status).toBe(200);
    expect(view1.text).toContain("Secret message");

    // Second view fails
    const view2 = await request(app).get(viewPath);
    expect(view2.status).toBe(410);
    expect(view2.body.error.code).toBe("CONSUMED");
  });

  it("lifecycle with expiry: create → expire → cleanup removes it", async () => {
    const config = testConfig(tmpDir);
    const { app, store } = createApp(config);
    const auth = { Authorization: "Bearer smoke-test-key" };

    // Create a render
    const createRes = await request(app)
      .post("/v1/renders")
      .set(auth)
      .send({
        content: "Ephemeral content",
        contentType: "text",
        ttlSeconds: 60,
      });

    expect(createRes.status).toBe(201);
    const { id } = createRes.body;

    // Manually backdate the expiry to simulate elapsed time
    const meta = await store.readMeta(id);
    expect(meta).not.toBeNull();
    meta!.expiresAt = new Date(Date.now() - 10_000).toISOString();
    await store.writeMeta(meta!);

    // View should now return 410 EXPIRED
    const viewPath = `/p/${id}`;
    const viewRes = await request(app).get(viewPath);
    expect(viewRes.status).toBe(410);
    expect(viewRes.body.error.code).toBe("EXPIRED");

    // Run cleanup job
    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();
    expect(result.removed).toBe(1);

    // Metadata and raw content are gone
    expect(await store.readMeta(id)).toBeNull();
    expect(await store.readRaw(id)).toBeNull();
  });

  it("private render lifecycle: create → view with sig → view without sig fails", async () => {
    const config = testConfig(tmpDir);
    const { app } = createApp(config);
    const auth = { Authorization: "Bearer smoke-test-key" };

    const createRes = await request(app)
      .post("/v1/renders")
      .set(auth)
      .send({
        content: "Private document",
        contentType: "text",
        ttlSeconds: 3600,
        private: true,
      });

    expect(createRes.status).toBe(201);
    const fullUrl = new URL(createRes.body.url);
    const viewPathWithSig = fullUrl.pathname + fullUrl.search;
    const viewPathNoSig = fullUrl.pathname;

    // With valid sig: success
    const viewOk = await request(app).get(viewPathWithSig);
    expect(viewOk.status).toBe(200);

    // Without sig: 403
    const viewFail = await request(app).get(viewPathNoSig);
    expect(viewFail.status).toBe(403);
  });
});
