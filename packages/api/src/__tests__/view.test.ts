import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Config, RenderMetadata } from "@glance/contracts";

function makeConfig(storagePath: string): Config {
  return {
    apiKey: "test-key-123",
    baseUrl: "https://glance.test",
    maxPayloadBytes: 2_097_152,
    ttlMinSeconds: 60,
    ttlMaxSeconds: 604_800,
    port: 3000,
    storagePath,
  };
}

function makeMeta(overrides: Partial<RenderMetadata> = {}): RenderMetadata {
  const now = new Date();
  return {
    id: "test-id",
    ownerKeyId: "test-key-123",
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 3600_000).toISOString(), // +1h
    contentType: "text",
    mode: "public",
    sizeBytes: 5,
    revokedAt: null,
    burnAfterRead: false,
    consumedAt: null,
    ...overrides,
  };
}

describe("GET /p/:id", () => {
  let tmpDir: string;
  let config: Config;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "glance-view-"));
    config = makeConfig(tmpDir);
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("returns 200 with rendered text content", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "abc", contentType: "text" });
    await store.createRender("abc", "Hello world", meta);

    const res = await request(app).get("/p/abc");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.text).toContain("Hello world");
    expect(res.text).toContain("<!DOCTYPE html>");
  });

  it("returns 200 with rendered markdown content", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "md1", contentType: "markdown" });
    await store.createRender("md1", "# Hello", meta);

    const res = await request(app).get("/p/md1");

    expect(res.status).toBe(200);
    expect(res.text).toContain("<h1>");
    expect(res.text).toContain("Hello");
  });

  it("returns 200 with sanitized HTML content", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "h1", contentType: "html" });
    await store.createRender(
      "h1",
      '<p>safe</p><script>alert("xss")</script>',
      meta,
    );

    const res = await request(app).get("/p/h1");

    expect(res.status).toBe(200);
    expect(res.text).toContain("<p>safe</p>");
    expect(res.text).not.toContain("<script");
  });

  it("returns 404 for non-existent id", async () => {
    const { app } = createApp(config);

    const res = await request(app).get("/p/nonexistent");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 410 for expired render", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({
      id: "expired",
      expiresAt: new Date(Date.now() - 60_000).toISOString(), // 1 min ago
    });
    await store.createRender("expired", "old content", meta);

    const res = await request(app).get("/p/expired");

    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe("EXPIRED");
    expect(res.text).not.toContain("old content");
  });

  it("returns 410 for revoked render", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({
      id: "revoked",
      revokedAt: new Date().toISOString(),
    });
    await store.createRender("revoked", "secret content", meta);

    const res = await request(app).get("/p/revoked");

    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe("REVOKED");
    expect(res.text).not.toContain("secret content");
  });

  // --- Security headers ---
  it("sets Content-Security-Policy header", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "csp" });
    await store.createRender("csp", "test", meta);

    const res = await request(app).get("/p/csp");

    expect(res.status).toBe(200);
    const csp = res.headers["content-security-policy"];
    expect(csp).toBeDefined();
    expect(csp).toContain("default-src");
    expect(csp).toContain("script-src 'none'");
  });

  it("sets X-Content-Type-Options: nosniff", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "nosniff" });
    await store.createRender("nosniff", "test", meta);

    const res = await request(app).get("/p/nosniff");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("sets Referrer-Policy: no-referrer", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "ref" });
    await store.createRender("ref", "test", meta);

    const res = await request(app).get("/p/ref");

    expect(res.headers["referrer-policy"]).toBe("no-referrer");
  });

  it("sets Cross-Origin-Resource-Policy: same-origin", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "corp" });
    await store.createRender("corp", "test", meta);

    const res = await request(app).get("/p/corp");

    expect(res.headers["cross-origin-resource-policy"]).toBe("same-origin");
  });

  // --- Does NOT require auth ---
  it("does not require auth for public view", async () => {
    const { app, store } = createApp(config);
    const meta = makeMeta({ id: "pub" });
    await store.createRender("pub", "public content", meta);

    // No Authorization header
    const res = await request(app).get("/p/pub");

    expect(res.status).toBe(200);
    expect(res.text).toContain("public content");
  });
});
