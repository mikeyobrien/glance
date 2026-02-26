import { randomBytes } from "node:crypto";

/**
 * Generate a cryptographically strong, URL-safe ID with 128-bit entropy.
 * Uses base64url encoding (no padding) for path-safe output.
 */
export function generateId(): string {
  return randomBytes(16).toString("base64url");
}
