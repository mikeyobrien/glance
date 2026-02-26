import type { RenderMetadata } from "@glance/contracts";
import type { UploadResult, RevokeResult } from "./api-client.js";

interface FormatOptions {
  json: boolean;
}

/**
 * Format upload result for display.
 */
export function formatUploadResult(
  result: UploadResult,
  opts: FormatOptions,
): string {
  if (opts.json) {
    return JSON.stringify(result);
  }
  return [
    `✓ Uploaded: ${result.id}`,
    `  URL: ${result.url}`,
    `  Expires: ${result.expiresAt}`,
  ].join("\n");
}

/**
 * Format render metadata for display.
 */
export function formatStatus(
  meta: RenderMetadata,
  opts: FormatOptions,
): string {
  if (opts.json) {
    return JSON.stringify(meta);
  }

  const lines = [
    `Render: ${meta.id}`,
    `  Type: ${meta.contentType}`,
    `  Mode: ${meta.mode}`,
    `  Size: ${meta.sizeBytes} bytes`,
    `  Created: ${meta.createdAt}`,
    `  Expires: ${meta.expiresAt}`,
  ];

  if (meta.revokedAt) {
    lines.push(`  Status: revoked (${meta.revokedAt})`);
  } else if (new Date(meta.expiresAt) <= new Date()) {
    lines.push("  Status: expired");
  } else {
    lines.push("  Status: active");
  }

  return lines.join("\n");
}

/**
 * Format revoke result for display.
 */
export function formatRevoke(
  result: RevokeResult,
  opts: FormatOptions,
): string {
  if (opts.json) {
    return JSON.stringify(result);
  }
  return `✓ Render ${result.id} revoked at ${result.revokedAt}`;
}
