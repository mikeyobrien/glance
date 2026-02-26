import express from "express";
import type { Config } from "@glance/contracts";
import { authMiddleware } from "./auth.js";
import { rendersRouter } from "./routes/renders.js";
import { viewRouter } from "./routes/view.js";
import { FileStore } from "./storage.js";
import { createRateLimiter } from "./rate-limit.js";
import { deriveSigningSecret } from "./signing.js";
import { requestLogger } from "./logger.js";

export interface AppOptions {
  /** Rate limit window in ms (default: 60000 = 1 minute) */
  rateLimitWindowMs?: number;
  /** Max requests per window (default: 60) */
  rateLimitMaxRequests?: number;
}

/**
 * Create the Glance API Express app.
 * Returns both the app (for testing) and the store (for inspection).
 */
export function createApp(config: Config, options: AppOptions = {}) {
  const app = express();
  const store = new FileStore(config.storagePath);

  // Resolve signing secret (explicit config or derived from API key)
  const signingSecret = config.signingSecret ?? deriveSigningSecret(config.apiKey);

  // Structured request logging
  app.use(requestLogger);

  // Body parsing
  app.use(express.json({ limit: "10mb" }));

  // Health endpoint (no auth, no rate limit)
  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  // Public routes (no auth, no rate limit)
  app.use("/p", viewRouter(config, store, signingSecret));

  // Rate limiter on write routes
  const rateLimiter = createRateLimiter({
    windowMs: options.rateLimitWindowMs ?? 60_000,
    maxRequests: options.rateLimitMaxRequests ?? 60,
  });

  // Authenticated + rate-limited routes
  app.use(
    "/v1/renders",
    rateLimiter,
    authMiddleware(config.apiKey),
    rendersRouter(config, store, signingSecret),
  );

  return { app, store };
}
