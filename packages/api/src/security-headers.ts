import type { Request, Response, NextFunction } from "express";

/**
 * Security headers for rendered pages.
 * Blocks all scripts, restricts resource loading, prevents sniffing.
 */
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'none'",
      "style-src 'unsafe-inline'", // for inline <style> in shell
      "img-src https: data:",
      "script-src 'none'",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  next();
}
