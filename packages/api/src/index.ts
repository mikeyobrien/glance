// @glance/api — HTTP service entry point (placeholder)
// Implementation in task-02

import { loadConfig, type Config } from "@glance/contracts";

export function createApp(config: Config) {
  // API server setup will be implemented in task-02
  return { config };
}

// Fail-fast startup: validate config before anything else
if (
  process.argv[1] &&
  (process.argv[1].endsWith("/index.js") ||
    process.argv[1].endsWith("/index.ts"))
) {
  try {
    const config = loadConfig();
    console.log(`Glance API ready on port ${config.port}`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
