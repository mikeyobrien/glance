import { FileStore } from "./storage.js";

export interface CleanupResult {
  scanned: number;
  removed: number;
  errors: number;
  durationMs: number;
}

export interface CleanupJob {
  run(): Promise<CleanupResult>;
}

/**
 * Create a cleanup job that scans all renders and removes
 * expired or revoked ones. Idempotent and safe to run repeatedly.
 */
export function createCleanupJob(store: FileStore): CleanupJob {
  return {
    async run(): Promise<CleanupResult> {
      const start = Date.now();
      const ids = await store.listMetaIds();
      let removed = 0;
      let errors = 0;
      const now = new Date();

      for (const id of ids) {
        try {
          const meta = await store.readMeta(id);
          if (!meta) continue;

          const expired = new Date(meta.expiresAt) <= now;
          const revoked = meta.revokedAt !== null;

          if (expired || revoked) {
            await store.deleteRender(id);
            removed++;
          }
        } catch {
          errors++;
        }
      }

      return {
        scanned: ids.length,
        removed,
        errors,
        durationMs: Date.now() - start,
      };
    },
  };
}
