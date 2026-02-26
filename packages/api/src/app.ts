import express from "express";
import type { Config } from "@glance/contracts";
import { authMiddleware } from "./auth.js";
import { rendersRouter } from "./routes/renders.js";
import { viewRouter } from "./routes/view.js";
import { FileStore } from "./storage.js";

/**
 * Create the Glance API Express app.
 * Returns both the app (for testing) and the store (for inspection).
 */
export function createApp(config: Config) {
  const app = express();
  const store = new FileStore(config.storagePath);

  // Body parsing
  app.use(express.json({ limit: "10mb" }));

  // Public routes (no auth)
  app.use("/p", viewRouter(config, store));

  // Authenticated routes
  app.use("/v1/renders", authMiddleware(config.apiKey), rendersRouter(config, store));

  return { app, store };
}
