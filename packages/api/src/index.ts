// @glance/api — HTTP service entry point

import { loadConfig } from "@glance/contracts";
import { createApp } from "./app.js";

export { createApp } from "./app.js";
export type { AppOptions } from "./app.js";
export { FileStore } from "./storage.js";
export { generateId } from "./id.js";
export { authMiddleware } from "./auth.js";
export { createSignature, verifySignature, deriveSigningSecret } from "./signing.js";
export { createRateLimiter } from "./rate-limit.js";
export type { RateLimitConfig } from "./rate-limit.js";
export { createCleanupJob } from "./cleanup.js";
export type { CleanupResult, CleanupJob } from "./cleanup.js";
export { requestLogger } from "./logger.js";

// Fail-fast startup when run directly
if (
  process.argv[1] &&
  (process.argv[1].endsWith("/index.js") ||
    process.argv[1].endsWith("/index.ts"))
) {
  try {
    const config = loadConfig();
    const { app } = createApp(config);
    app.listen(config.port, () => {
      console.log(`Glance API listening on port ${config.port}`);
    });
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
