import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { FileStore } from "../storage.js";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { RenderMetadata } from "@glance/contracts";

describe("FileStore", () => {
  let dir: string;
  let store: FileStore;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-test-"));
    store = new FileStore(dir);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  const sampleMeta: RenderMetadata = {
    id: "test-id-abc",
    ownerKeyId: "key-1",
    createdAt: "2026-02-26T01:00:00Z",
    expiresAt: "2026-02-27T01:00:00Z",
    contentType: "text",
    mode: "public",
    sizeBytes: 11,
    revokedAt: null,
    burnAfterRead: false,
    consumedAt: null,
  };

  describe("writeRaw + readRaw", () => {
    it("round-trips raw content", async () => {
      await store.writeRaw("test-id", "Hello World");
      const content = await store.readRaw("test-id");
      expect(content).toBe("Hello World");
    });

    it("readRaw returns null for missing id", async () => {
      const result = await store.readRaw("nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("writeMeta + readMeta", () => {
    it("round-trips metadata", async () => {
      await store.writeMeta(sampleMeta);
      const read = await store.readMeta("test-id-abc");
      expect(read).toEqual(sampleMeta);
    });

    it("readMeta returns null for missing id", async () => {
      const result = await store.readMeta("nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("createRender (atomic write)", () => {
    it("stores both raw content and metadata", async () => {
      await store.createRender("test-id-abc", "Hello World", sampleMeta);
      const raw = await store.readRaw("test-id-abc");
      const meta = await store.readMeta("test-id-abc");
      expect(raw).toBe("Hello World");
      expect(meta).toEqual(sampleMeta);
    });
  });
});
