import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { FileStore } from "../storage.js";
import { createCleanupJob, type CleanupResult } from "../cleanup.js";
import type { RenderMetadata } from "@glance/contracts";

function makeMeta(
  id: string,
  overrides: Partial<RenderMetadata> = {},
): RenderMetadata {
  const now = new Date();
  return {
    id,
    ownerKeyId: "test-key",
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

describe("cleanup job", () => {
  let tmpDir: string;
  let store: FileStore;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "glance-cleanup-"));
    store = new FileStore(tmpDir);
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("removes expired renders", async () => {
    const pastDate = new Date(Date.now() - 60_000).toISOString();
    await store.createRender("exp1", "content1", makeMeta("exp1", { expiresAt: pastDate }));
    await store.createRender("exp2", "content2", makeMeta("exp2", { expiresAt: pastDate }));

    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();

    expect(result.removed).toBe(2);
    expect(result.errors).toBe(0);
    expect(await store.readMeta("exp1")).toBeNull();
    expect(await store.readRaw("exp1")).toBeNull();
    expect(await store.readMeta("exp2")).toBeNull();
    expect(await store.readRaw("exp2")).toBeNull();
  });

  it("leaves unexpired renders untouched", async () => {
    const futureDate = new Date(Date.now() + 3600_000).toISOString();
    await store.createRender("live1", "content", makeMeta("live1", { expiresAt: futureDate }));

    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();

    expect(result.removed).toBe(0);
    expect(await store.readMeta("live1")).not.toBeNull();
    expect(await store.readRaw("live1")).not.toBeNull();
  });

  it("removes revoked renders regardless of expiry", async () => {
    const futureDate = new Date(Date.now() + 3600_000).toISOString();
    const revokedAt = new Date(Date.now() - 60_000).toISOString();
    await store.createRender(
      "rev1",
      "content",
      makeMeta("rev1", { expiresAt: futureDate, revokedAt }),
    );

    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();

    // Revoked renders are eligible for cleanup
    expect(result.removed).toBe(1);
    expect(await store.readMeta("rev1")).toBeNull();
  });

  it("handles empty store gracefully", async () => {
    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();

    expect(result.removed).toBe(0);
    expect(result.scanned).toBe(0);
    expect(result.errors).toBe(0);
  });

  it("is idempotent — running twice doesn't error", async () => {
    const pastDate = new Date(Date.now() - 60_000).toISOString();
    await store.createRender("exp1", "content", makeMeta("exp1", { expiresAt: pastDate }));

    const cleanup = createCleanupJob(store);
    const r1 = await cleanup.run();
    expect(r1.removed).toBe(1);

    const r2 = await cleanup.run();
    expect(r2.removed).toBe(0);
    expect(r2.errors).toBe(0);
  });

  it("returns scan and timing info in result", async () => {
    const pastDate = new Date(Date.now() - 60_000).toISOString();
    await store.createRender("a", "c", makeMeta("a", { expiresAt: pastDate }));
    await store.createRender("b", "c", makeMeta("b")); // live

    const cleanup = createCleanupJob(store);
    const result = await cleanup.run();

    expect(result.scanned).toBe(2);
    expect(result.removed).toBe(1);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });
});
