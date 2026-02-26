// @glance/renderer — Content rendering and sanitization (placeholder)
// Implementation in task-03

import type { ContentType } from "@glance/contracts";

export interface RenderResult {
  html: string;
  contentType: ContentType;
}

/**
 * Render content to safe HTML.
 * Placeholder — actual markdown/HTML sanitization in task-03.
 */
export function render(
  _content: string,
  _contentType: ContentType,
): RenderResult {
  throw new Error("Renderer not yet implemented (task-03)");
}
