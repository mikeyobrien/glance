import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Readable } from "node:stream";
import { readFileSource, readStdinSource, readUrlSource, inferContentType } from "../source.js";

describe("readFileSource", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-src-test-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("reads file content as string", async () => {
    const path = join(dir, "test.txt");
    await writeFile(path, "hello world");
    const content = await readFileSource(path);
    expect(content).toBe("hello world");
  });

  it("throws on missing file", async () => {
    await expect(readFileSource(join(dir, "nope.txt"))).rejects.toThrow();
  });
});

describe("readStdinSource", () => {
  it("reads from a readable stream", async () => {
    const stream = Readable.from(["hello ", "from ", "stdin"]);
    const content = await readStdinSource(stream);
    expect(content).toBe("hello from stdin");
  });

  it("handles empty stdin", async () => {
    const stream = Readable.from([]);
    const content = await readStdinSource(stream);
    expect(content).toBe("");
  });
});

describe("readUrlSource", () => {
  it("fetches content from URL", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve("# Remote content"),
    });
    const content = await readUrlSource("https://example.com/doc.md", fetch);
    expect(content).toBe("# Remote content");
    expect(fetch).toHaveBeenCalledWith("https://example.com/doc.md");
  });

  it("throws on fetch failure", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
    });
    await expect(
      readUrlSource("https://example.com/missing", fetch),
    ).rejects.toThrow("Failed to fetch URL: 404 Not Found");
  });

  it("throws on network error", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("DNS resolution failed"));
    await expect(
      readUrlSource("https://bad.example.com", fetch),
    ).rejects.toThrow("DNS resolution failed");
  });
});

describe("inferContentType", () => {
  it("infers html from .html extension", () => {
    expect(inferContentType("report.html")).toBe("html");
  });

  it("infers html from .htm extension", () => {
    expect(inferContentType("page.htm")).toBe("html");
  });

  it("infers markdown from .md extension", () => {
    expect(inferContentType("notes.md")).toBe("markdown");
  });

  it("infers markdown from .markdown extension", () => {
    expect(inferContentType("doc.markdown")).toBe("markdown");
  });

  it("infers text from .txt extension", () => {
    expect(inferContentType("log.txt")).toBe("text");
  });

  it("defaults to text for unknown extensions", () => {
    expect(inferContentType("data.csv")).toBe("text");
  });

  it("defaults to text for no extension", () => {
    expect(inferContentType("README")).toBe("text");
  });

  it("handles paths with directories", () => {
    expect(inferContentType("/home/user/docs/report.html")).toBe("html");
  });

  it("is case-insensitive", () => {
    expect(inferContentType("FILE.HTML")).toBe("html");
    expect(inferContentType("notes.MD")).toBe("markdown");
  });
});
