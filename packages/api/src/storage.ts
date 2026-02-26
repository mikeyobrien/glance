import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { RenderMetadata } from "@glance/contracts";

/**
 * Filesystem-backed storage for render content and metadata.
 * Layout:
 *   {basePath}/raw/{id}       — raw uploaded content
 *   {basePath}/meta/{id}.json — metadata JSON
 */
export class FileStore {
  private rawDir: string;
  private metaDir: string;

  constructor(basePath: string) {
    this.rawDir = join(basePath, "raw");
    this.metaDir = join(basePath, "meta");
  }

  async writeRaw(id: string, content: string): Promise<void> {
    await mkdir(this.rawDir, { recursive: true });
    await writeFile(join(this.rawDir, id), content, "utf-8");
  }

  async readRaw(id: string): Promise<string | null> {
    try {
      return await readFile(join(this.rawDir, id), "utf-8");
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }

  async writeMeta(meta: RenderMetadata): Promise<void> {
    await mkdir(this.metaDir, { recursive: true });
    await writeFile(
      join(this.metaDir, `${meta.id}.json`),
      JSON.stringify(meta),
      "utf-8",
    );
  }

  async readMeta(id: string): Promise<RenderMetadata | null> {
    try {
      const data = await readFile(
        join(this.metaDir, `${id}.json`),
        "utf-8",
      );
      return JSON.parse(data) as RenderMetadata;
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }

  /**
   * Atomic-ish create: writes raw content then metadata.
   * If metadata write fails, raw content is orphaned (acceptable for MVP;
   * expiry job will clean up orphans).
   */
  async createRender(
    id: string,
    content: string,
    meta: RenderMetadata,
  ): Promise<void> {
    await this.writeRaw(id, content);
    await this.writeMeta(meta);
  }

  /**
   * List all render IDs by scanning the meta directory.
   * Returns an empty array if the meta dir doesn't exist yet.
   */
  async listMetaIds(): Promise<string[]> {
    try {
      const files = await readdir(this.metaDir);
      return files
        .filter((f) => f.endsWith(".json"))
        .map((f) => f.replace(/\.json$/, ""));
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }
  }

  /**
   * Delete a render's raw content and metadata files.
   * Silently ignores already-deleted files (idempotent).
   */
  async deleteRender(id: string): Promise<void> {
    await rm(join(this.rawDir, id), { force: true });
    await rm(join(this.metaDir, `${id}.json`), { force: true });
  }
}
