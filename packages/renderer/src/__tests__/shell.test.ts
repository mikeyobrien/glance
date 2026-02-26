import { describe, it, expect } from "vitest";
import { wrapInShell } from "../shell.js";

describe("wrapInShell", () => {
  it("produces a complete HTML document", () => {
    const result = wrapInShell("<p>hello</p>");
    expect(result).toContain("<!DOCTYPE html>");
    expect(result).toContain("<html");
    expect(result).toContain("</html>");
    expect(result).toContain("<head>");
    expect(result).toContain("<body>");
  });

  it("embeds the rendered content in the body", () => {
    const result = wrapInShell("<h1>Title</h1>");
    expect(result).toContain("<h1>Title</h1>");
  });

  it("includes charset meta tag", () => {
    const result = wrapInShell("<p>test</p>");
    expect(result).toContain('charset="utf-8"');
  });

  it("includes viewport meta tag", () => {
    const result = wrapInShell("<p>test</p>");
    expect(result).toContain("viewport");
  });

  it("does not contain any inline scripts", () => {
    const result = wrapInShell("<p>test</p>");
    expect(result).not.toMatch(/<script[\s>]/i);
  });

  it("contains basic styling for readability", () => {
    const result = wrapInShell("<p>test</p>");
    // Should have some CSS for readable content
    expect(result).toContain("<style>");
    expect(result).toContain("max-width");
  });
});
