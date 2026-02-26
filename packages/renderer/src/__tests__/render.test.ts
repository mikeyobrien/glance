import { describe, it, expect } from "vitest";
import { render, renderText, renderMarkdown, renderHtml } from "../render.js";

describe("renderText", () => {
  it("escapes HTML entities in plain text", () => {
    const result = renderText('<script>alert("xss")</script>');
    expect(result).not.toContain("<script");
    expect(result).toContain("&lt;script&gt;");
  });

  it("wraps output in pre tag", () => {
    const result = renderText("hello world");
    expect(result).toContain("<pre>");
    expect(result).toContain("hello world");
    expect(result).toContain("</pre>");
  });

  it("preserves whitespace and newlines", () => {
    const result = renderText("line 1\n  indented\nline 3");
    expect(result).toContain("line 1\n  indented\nline 3");
  });

  it("handles empty string", () => {
    const result = renderText("");
    expect(result).toContain("<pre>");
  });
});

describe("renderMarkdown", () => {
  it("converts headings", () => {
    const result = renderMarkdown("# Title");
    expect(result).toContain("<h1>");
    expect(result).toContain("Title");
  });

  it("converts bold and italic", () => {
    const result = renderMarkdown("**bold** and *italic*");
    expect(result).toContain("<strong>bold</strong>");
    expect(result).toContain("<em>italic</em>");
  });

  it("converts code blocks", () => {
    const result = renderMarkdown("```\ncode\n```");
    expect(result).toContain("<code>");
  });

  it("converts links", () => {
    const result = renderMarkdown("[link](https://example.com)");
    expect(result).toContain("https://example.com");
    expect(result).toContain("link");
  });

  it("converts lists", () => {
    const result = renderMarkdown("- one\n- two\n- three");
    expect(result).toContain("<ul>");
    expect(result).toContain("<li>");
  });

  it("sanitizes dangerous markdown output", () => {
    // Markdown that produces dangerous HTML
    const result = renderMarkdown(
      '[click](javascript:alert(1))',
    );
    expect(result).not.toContain("javascript:");
  });

  it("handles empty string", () => {
    const result = renderMarkdown("");
    expect(result).toBeDefined();
  });
});

describe("renderHtml", () => {
  it("passes through safe HTML", () => {
    const result = renderHtml("<p>Hello <strong>world</strong></p>");
    expect(result).toContain("<p>");
    expect(result).toContain("<strong>world</strong>");
  });

  it("strips script tags from HTML", () => {
    const result = renderHtml('<p>safe</p><script>alert("xss")</script>');
    expect(result).not.toContain("<script");
    expect(result).toContain("<p>safe</p>");
  });

  it("strips event handlers from HTML", () => {
    const result = renderHtml('<div onmouseover="evil()">hover</div>');
    expect(result).not.toContain("onmouseover");
  });
});

describe("render (dispatcher)", () => {
  it("dispatches text content type", () => {
    const result = render("hello", "text");
    expect(result.contentType).toBe("text");
    expect(result.html).toContain("<pre>");
  });

  it("dispatches markdown content type", () => {
    const result = render("# Title", "markdown");
    expect(result.contentType).toBe("markdown");
    expect(result.html).toContain("<h1>");
  });

  it("dispatches html content type", () => {
    const result = render("<p>hello</p>", "html");
    expect(result.contentType).toBe("html");
    expect(result.html).toContain("<p>hello</p>");
  });
});
