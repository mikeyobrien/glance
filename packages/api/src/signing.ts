import { createHmac, timingSafeEqual } from "node:crypto";

const PEPPER = "glance-signing-v1";

/**
 * Create an HMAC-SHA256 signature for a render ID.
 * Used for private-link URL tokens.
 */
export function createSignature(secret: string, id: string): string {
  return createHmac("sha256", secret).update(id).digest("hex");
}

/**
 * Verify a signature using timing-safe comparison.
 * Returns false for malformed or incorrect signatures.
 */
export function verifySignature(
  secret: string,
  id: string,
  sig: string,
): boolean {
  if (!sig || !/^[0-9a-f]+$/i.test(sig)) return false;

  const expected = createSignature(secret, id);
  const expectedBuf = Buffer.from(expected, "utf-8");
  const receivedBuf = Buffer.from(sig, "utf-8");

  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Derive a signing secret from an API key when no explicit
 * GLANCE_SIGNING_SECRET is configured. Uses HMAC with a static
 * pepper to produce a deterministic but distinct secret.
 */
export function deriveSigningSecret(apiKey: string): string {
  return createHmac("sha256", PEPPER).update(apiKey).digest("hex");
}
