import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";

/**
 * Express middleware factory that validates Bearer token auth
 * against the configured API key using timing-safe comparison.
 */
export function authMiddleware(apiKey: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Missing or invalid Authorization header",
        },
      });
      return;
    }

    const token = header.slice(7);

    // Timing-safe comparison to prevent timing attacks
    const expected = Buffer.from(apiKey, "utf-8");
    const received = Buffer.from(token, "utf-8");

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid API key",
        },
      });
      return;
    }

    next();
  };
}
