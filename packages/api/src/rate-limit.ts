import type { Request, Response, NextFunction } from "express";

export interface RateLimitConfig {
  /** Time window in milliseconds */
  windowMs: number;
  /** Maximum requests per window per key */
  maxRequests: number;
}

interface Window {
  count: number;
  resetAt: number;
}

/**
 * In-memory sliding-window rate limiter.
 * Tracks both IP and API key (if present) — whichever hits the
 * limit first triggers the block.
 */
export function createRateLimiter(config: RateLimitConfig) {
  const windows = new Map<string, Window>();

  function check(key: string, now: number): { allowed: boolean; retryAfterSec: number } {
    let win = windows.get(key);

    if (!win || now >= win.resetAt) {
      win = { count: 0, resetAt: now + config.windowMs };
      windows.set(key, win);
    }

    if (win.count >= config.maxRequests) {
      const retryAfterSec = Math.ceil((win.resetAt - now) / 1000);
      return { allowed: false, retryAfterSec };
    }

    win.count++;
    return { allowed: true, retryAfterSec: 0 };
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const ip = req.ip ?? "unknown";

    // Check IP limit
    const ipResult = check(`ip:${ip}`, now);
    if (!ipResult.allowed) {
      res.setHeader("Retry-After", String(ipResult.retryAfterSec));
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests, please try again later",
        },
      });
      return;
    }

    // Check API key limit (if present)
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const key = authHeader.slice(7);
      const keyResult = check(`key:${key}`, now);
      if (!keyResult.allowed) {
        res.setHeader("Retry-After", String(keyResult.retryAfterSec));
        res.status(429).json({
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests, please try again later",
          },
        });
        return;
      }
    }

    next();
  };
}
