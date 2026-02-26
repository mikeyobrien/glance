import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import type { Readable } from "node:stream";

/**
 * Read content from a local file path.
 */
export async function readFileSource(path: string): Promise<string> {
  return readFile(path, "utf-8");
}

/**
 * Read content from a readable stream (stdin).
 */
export async function readStdinSource(stream: Readable): Promise<string> {
  const chunks: string[] = [];
  for await (const chunk of stream) {
    chunks.push(typeof chunk === "string" ? chunk : chunk.toString("utf-8"));
  }
  return chunks.join("");
}

/**
 * Fetch content from a remote URL (client-side fetch).
 */
export async function readUrlSource(
  url: string,
  fetchFn: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  const res = await fetchFn(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch URL: ${res.status} ${res.statusText}`);
  }
  return res.text();
}

const EXTENSION_MAP: Record<string, string> = {
  ".html": "html",
  ".htm": "html",
  ".md": "markdown",
  ".markdown": "markdown",
  ".txt": "text",
  ".text": "text",
};

/**
 * Infer content type from a file path's extension.
 * Returns "text" for unknown or missing extensions.
 */
export function inferContentType(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  return EXTENSION_MAP[ext] ?? "text";
}
