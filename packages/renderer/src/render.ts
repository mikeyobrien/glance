import { marked } from "marked";
import type { ContentType } from "@glance/contracts";
import { sanitize } from "./sanitize.js";

export interface RenderResult {
  html: string;
  contentType: ContentType;
}

/**
 * Render plain text: escape HTML entities and wrap in <pre>.
 */
export function renderText(content: string): string {
  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return `<pre>${escaped}</pre>`;
}

/**
 * Render markdown to sanitized HTML.
 */
export function renderMarkdown(content: string): string {
  const raw = marked.parse(content, { async: false }) as string;
  return sanitize(raw);
}

/**
 * Sanitize untrusted HTML.
 */
export function renderHtml(content: string): string {
  return sanitize(content);
}

/**
 * Dispatch content rendering by type.
 */
export function render(content: string, contentType: ContentType): RenderResult {
  let html: string;
  switch (contentType) {
    case "text":
      html = renderText(content);
      break;
    case "markdown":
      html = renderMarkdown(content);
      break;
    case "html":
      html = renderHtml(content);
      break;
  }
  return { html, contentType };
}
