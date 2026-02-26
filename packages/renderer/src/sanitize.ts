import sanitizeHtml from "sanitize-html";

/**
 * Strict HTML sanitizer with allowlist.
 * Blocks all active content (scripts, event handlers, dangerous URLs).
 */
export function sanitize(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      // Block structure
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "div", "span", "br", "hr",
      "blockquote", "pre", "code",
      // Lists
      "ul", "ol", "li",
      // Tables
      "table", "thead", "tbody", "tfoot", "tr", "th", "td",
      // Inline formatting
      "strong", "b", "em", "i", "u", "s", "del", "ins",
      "sub", "sup", "mark", "small",
      // Links and images
      "a", "img",
      // Definition lists
      "dl", "dt", "dd",
      // Details
      "details", "summary",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel", "target"],
      img: ["src", "alt", "title", "width", "height"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
      code: ["class"], // for syntax highlighting class names
    },
    allowedSchemes: ["http", "https", "mailto"],
    // Force all links to have safe rel attribute
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer",
        target: "_blank",
      }),
    },
    // Strip everything not in allowlist (don't encode — remove)
    disallowedTagsMode: "discard",
  });
}
