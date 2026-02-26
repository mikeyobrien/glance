import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runCli } from "../run.js";

/**
 * Integration tests for the CLI.
 * Uses runCli() which returns { exitCode, stdout, stderr }
 * without actually calling process.exit or writing to real stdout/stderr.
 */

describe("CLI integration", () => {
  let dir: string;
  let mockFetchOk: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "glance-cli-test-"));
    mockFetchOk = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () =>
        Promise.resolve({
          id: "test-id",
          url: "https://glance.sh/p/test-id",
          expiresAt: "2026-02-27T00:00:00.000Z",
        }),
      text: () =>
        Promise.resolve(
          JSON.stringify({
            id: "test-id",
            url: "https://glance.sh/p/test-id",
            expiresAt: "2026-02-27T00:00:00.000Z",
          }),
        ),
    });
  });

  const env = {
    GLANCE_API_KEY: "test-key",
    GLANCE_BASE_URL: "https://glance.sh",
  };

  describe("upload from file", () => {
    it("uploads file and prints URL", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello world");

      const result = await runCli(["upload", file], {
        env,
        fetch: mockFetchOk,
      });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain("https://glance.sh/p/test-id");
    });

    it("infers content type from file extension", async () => {
      const file = join(dir, "doc.md");
      await writeFile(file, "# Title");

      await runCli(["upload", file], { env, fetch: mockFetchOk });

      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.contentType).toBe("markdown");
    });

    it("respects explicit --type flag", async () => {
      const file = join(dir, "data.txt");
      await writeFile(file, "<p>html content</p>");

      await runCli(["upload", file, "--type", "html"], {
        env,
        fetch: mockFetchOk,
      });

      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.contentType).toBe("html");
    });

    it("passes --ttl as seconds", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello");

      await runCli(["upload", file, "--ttl", "2h"], {
        env,
        fetch: mockFetchOk,
      });

      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.ttlSeconds).toBe(7200);
    });

    it("passes --private flag", async () => {
      const file = join(dir, "secret.txt");
      await writeFile(file, "secret");

      await runCli(["upload", file, "--private"], {
        env,
        fetch: mockFetchOk,
      });

      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.private).toBe(true);
    });

    it("passes --burn-after-read flag", async () => {
      const file = join(dir, "burn.txt");
      await writeFile(file, "burn me");

      await runCli(["upload", file, "--burn-after-read"], {
        env,
        fetch: mockFetchOk,
      });

      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.burnAfterRead).toBe(true);
    });

    it("outputs JSON with --json flag", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello");

      const result = await runCli(["upload", file, "--json"], {
        env,
        fetch: mockFetchOk,
      });

      const parsed = JSON.parse(result.stdout);
      expect(parsed.id).toBe("test-id");
      expect(parsed.url).toBe("https://glance.sh/p/test-id");
    });
  });

  describe("upload from stdin", () => {
    it("reads from stdin and uploads", async () => {
      const result = await runCli(["upload", "--stdin", "--type", "text"], {
        env,
        fetch: mockFetchOk,
        stdin: "piped content",
      });

      expect(result.exitCode).toBe(0);
      const body = JSON.parse(mockFetchOk.mock.calls[0][1].body);
      expect(body.content).toBe("piped content");
    });

    it("requires --type with --stdin", async () => {
      const result = await runCli(["upload", "--stdin"], {
        env,
        fetch: mockFetchOk,
        stdin: "content",
      });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain("--type");
    });
  });

  describe("upload from URL", () => {
    it("fetches URL content and uploads", async () => {
      const urlFetch = vi.fn().mockImplementation((url: string) => {
        if (url === "https://example.com/doc.md") {
          return Promise.resolve({
            ok: true,
            text: () => Promise.resolve("# Remote doc"),
          });
        }
        // API call
        return Promise.resolve({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              id: "url-id",
              url: "https://glance.sh/p/url-id",
              expiresAt: "2026-02-27T00:00:00.000Z",
            }),
          text: () =>
            Promise.resolve(
              JSON.stringify({
                id: "url-id",
                url: "https://glance.sh/p/url-id",
                expiresAt: "2026-02-27T00:00:00.000Z",
              }),
            ),
        });
      });

      const result = await runCli(
        ["upload", "--from-url", "https://example.com/doc.md"],
        { env, fetch: urlFetch },
      );

      expect(result.exitCode).toBe(0);
      // Should have made 2 fetch calls: one for URL, one for API upload
      expect(urlFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe("status command", () => {
    it("shows render metadata", async () => {
      const meta = {
        id: "abc",
        ownerKeyId: "key",
        createdAt: "2026-02-26T00:00:00.000Z",
        expiresAt: "2026-02-27T00:00:00.000Z",
        contentType: "text",
        mode: "public",
        sizeBytes: 42,
        revokedAt: null,
      };
      const fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(meta),
        text: () => Promise.resolve(JSON.stringify(meta)),
      });

      const result = await runCli(["status", "abc"], { env, fetch });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain("abc");
    });

    it("shows error for missing render", async () => {
      const fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () =>
          Promise.resolve({
            error: { code: "NOT_FOUND", message: "Render not found" },
          }),
        text: () =>
          Promise.resolve(
            JSON.stringify({
              error: { code: "NOT_FOUND", message: "Render not found" },
            }),
          ),
      });

      const result = await runCli(["status", "missing"], { env, fetch });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain("NOT_FOUND");
    });
  });

  describe("revoke command", () => {
    it("revokes a render and confirms", async () => {
      const fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            id: "abc",
            revokedAt: "2026-02-26T12:00:00.000Z",
          }),
        text: () =>
          Promise.resolve(
            JSON.stringify({
              id: "abc",
              revokedAt: "2026-02-26T12:00:00.000Z",
            }),
          ),
      });

      const result = await runCli(["revoke", "abc"], { env, fetch });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain("revoked");
    });
  });

  describe("error handling", () => {
    it("fails with missing GLANCE_API_KEY", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello");

      const result = await runCli(["upload", file], {
        env: { GLANCE_BASE_URL: "https://glance.sh" },
        fetch: mockFetchOk,
      });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain("GLANCE_API_KEY");
    });

    it("fails with missing GLANCE_BASE_URL", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello");

      const result = await runCli(["upload", file], {
        env: { GLANCE_API_KEY: "key" },
        fetch: mockFetchOk,
      });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain("GLANCE_BASE_URL");
    });

    it("fails when API returns error", async () => {
      const file = join(dir, "test.txt");
      await writeFile(file, "hello");

      const failFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () =>
          Promise.resolve({
            error: { code: "INTERNAL_ERROR", message: "Server error" },
          }),
        text: () =>
          Promise.resolve(
            JSON.stringify({
              error: { code: "INTERNAL_ERROR", message: "Server error" },
            }),
          ),
      });

      const result = await runCli(["upload", file], {
        env,
        fetch: failFetch,
      });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain("INTERNAL_ERROR");
    });
  });
});
