import { describe, it, expect } from "vitest";
import { sanitize } from "../sanitize.js";

describe("sanitize", () => {
  // --- Safe content passes through ---
  it("allows basic formatting tags", () => {
    const input = "<p><strong>bold</strong> and <em>italic</em></p>";
    const result = sanitize(input);
    expect(result).toContain("<strong>bold</strong>");
    expect(result).toContain("<em>italic</em>");
  });

  it("allows links with href", () => {
    const input = '<a href="https://example.com">link</a>';
    const result = sanitize(input);
    expect(result).toContain('href="https://example.com"');
    expect(result).toContain("link");
  });

  it("allows code blocks", () => {
    const input = "<pre><code>const x = 1;</code></pre>";
    const result = sanitize(input);
    expect(result).toContain("<pre>");
    expect(result).toContain("<code>");
  });

  it("allows images with src and alt", () => {
    const input = '<img src="https://example.com/img.png" alt="photo">';
    const result = sanitize(input);
    expect(result).toContain("src=");
    expect(result).toContain('alt="photo"');
  });

  it("allows headings", () => {
    const input = "<h1>Title</h1><h2>Sub</h2><h3>Sub-sub</h3>";
    const result = sanitize(input);
    expect(result).toContain("<h1>");
    expect(result).toContain("<h2>");
    expect(result).toContain("<h3>");
  });

  it("allows lists", () => {
    const input = "<ul><li>one</li></ul><ol><li>two</li></ol>";
    const result = sanitize(input);
    expect(result).toContain("<ul>");
    expect(result).toContain("<ol>");
    expect(result).toContain("<li>");
  });

  it("allows blockquotes", () => {
    const input = "<blockquote>quoted text</blockquote>";
    const result = sanitize(input);
    expect(result).toContain("<blockquote>");
  });

  it("allows tables", () => {
    const input =
      "<table><thead><tr><th>H</th></tr></thead><tbody><tr><td>D</td></tr></tbody></table>";
    const result = sanitize(input);
    expect(result).toContain("<table>");
    expect(result).toContain("<th>");
    expect(result).toContain("<td>");
  });

  // --- Dangerous content is stripped ---
  it("strips script tags", () => {
    const input = '<script>alert("xss")</script><p>safe</p>';
    const result = sanitize(input);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("alert");
    expect(result).toContain("<p>safe</p>");
  });

  it("strips inline event handlers", () => {
    const input = '<img src="x" onerror="alert(1)">';
    const result = sanitize(input);
    expect(result).not.toContain("onerror");
    expect(result).not.toContain("alert");
  });

  it("strips onclick handlers", () => {
    const input = '<div onclick="evil()">click me</div>';
    const result = sanitize(input);
    expect(result).not.toContain("onclick");
    expect(result).not.toContain("evil");
  });

  it("strips javascript: URLs in hrefs", () => {
    const input = '<a href="javascript:alert(1)">click</a>';
    const result = sanitize(input);
    expect(result).not.toContain("javascript:");
  });

  it("strips javascript: URLs in img src", () => {
    const input = '<img src="javascript:alert(1)">';
    const result = sanitize(input);
    expect(result).not.toContain("javascript:");
  });

  it("strips data: URLs in img src", () => {
    const input =
      '<img src="data:text/html,<script>alert(1)</script>">';
    const result = sanitize(input);
    expect(result).not.toContain("data:");
  });

  it("strips style tags", () => {
    const input = "<style>body { background: red; }</style><p>text</p>";
    const result = sanitize(input);
    expect(result).not.toContain("<style");
    expect(result).toContain("<p>text</p>");
  });

  it("strips iframe tags", () => {
    const input = '<iframe src="https://evil.com"></iframe>';
    const result = sanitize(input);
    expect(result).not.toContain("<iframe");
  });

  it("strips form tags", () => {
    const input =
      '<form action="https://evil.com"><input type="text"></form>';
    const result = sanitize(input);
    expect(result).not.toContain("<form");
    expect(result).not.toContain("<input");
  });

  it("strips object/embed tags", () => {
    const input = '<object data="evil.swf"></object><embed src="evil.swf">';
    const result = sanitize(input);
    expect(result).not.toContain("<object");
    expect(result).not.toContain("<embed");
  });

  it("strips base tag (URL hijacking)", () => {
    const input = '<base href="https://evil.com"><a href="/page">link</a>';
    const result = sanitize(input);
    expect(result).not.toContain("<base");
  });

  it("strips meta refresh", () => {
    const input =
      '<meta http-equiv="refresh" content="0;url=https://evil.com">';
    const result = sanitize(input);
    expect(result).not.toContain("<meta");
  });

  it("strips SVG with embedded script", () => {
    const input =
      '<svg onload="alert(1)"><circle r="10"></circle></svg>';
    const result = sanitize(input);
    expect(result).not.toContain("onload");
    expect(result).not.toContain("alert");
  });

  // --- Edge cases ---
  it("handles empty string", () => {
    expect(sanitize("")).toBe("");
  });

  it("handles plain text (no tags)", () => {
    const result = sanitize("just some text");
    expect(result).toBe("just some text");
  });

  it("forces links to open with rel noopener", () => {
    const input = '<a href="https://example.com">link</a>';
    const result = sanitize(input);
    expect(result).toContain("noopener");
  });
});
