import { describe, it, expect, beforeEach, vi } from "vitest";
import { GlanceClient } from "../api-client.js";

function mockFetch(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  });
}

describe("GlanceClient", () => {
  const baseUrl = "https://glance.sh";
  const apiKey = "test-key-123";

  describe("upload", () => {
    it("sends POST /v1/renders with auth header and body", async () => {
      const fetch = mockFetch(201, {
        id: "abc123",
        url: "https://glance.sh/p/abc123",
        expiresAt: "2026-02-27T00:00:00.000Z",
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      const result = await client.upload({
        content: "hello",
        contentType: "text",
        ttlSeconds: 3600,
      });

      expect(fetch).toHaveBeenCalledOnce();
      const [url, opts] = fetch.mock.calls[0];
      expect(url).toBe("https://glance.sh/v1/renders");
      expect(opts.method).toBe("POST");
      expect(opts.headers["Authorization"]).toBe("Bearer test-key-123");
      expect(opts.headers["Content-Type"]).toBe("application/json");
      expect(JSON.parse(opts.body)).toEqual({
        content: "hello",
        contentType: "text",
        ttlSeconds: 3600,
      });
      expect(result).toEqual({
        id: "abc123",
        url: "https://glance.sh/p/abc123",
        expiresAt: "2026-02-27T00:00:00.000Z",
      });
    });

    it("passes optional flags (private, burnAfterRead)", async () => {
      const fetch = mockFetch(201, {
        id: "x",
        url: "https://glance.sh/p/x",
        expiresAt: "2026-02-27T00:00:00.000Z",
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      await client.upload({
        content: "secret",
        contentType: "markdown",
        ttlSeconds: 60,
        private: true,
        burnAfterRead: true,
      });

      const body = JSON.parse(fetch.mock.calls[0][1].body);
      expect(body.private).toBe(true);
      expect(body.burnAfterRead).toBe(true);
    });

    it("throws on API error with code and message", async () => {
      const fetch = mockFetch(400, {
        error: { code: "VALIDATION_ERROR", message: "content must not be empty" },
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      await expect(
        client.upload({ content: "", contentType: "text", ttlSeconds: 3600 }),
      ).rejects.toThrow("VALIDATION_ERROR: content must not be empty");
    });

    it("throws on network failure", async () => {
      const fetch = vi.fn().mockRejectedValue(new Error("fetch failed"));
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      await expect(
        client.upload({ content: "x", contentType: "text", ttlSeconds: 3600 }),
      ).rejects.toThrow("fetch failed");
    });
  });

  describe("status", () => {
    it("sends GET /v1/renders/:id with auth", async () => {
      const meta = {
        id: "abc",
        ownerKeyId: "key",
        createdAt: "2026-02-26T00:00:00.000Z",
        expiresAt: "2026-02-27T00:00:00.000Z",
        contentType: "text",
        mode: "public",
        sizeBytes: 5,
        revokedAt: null,
      };
      const fetch = mockFetch(200, meta);
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      const result = await client.status("abc");

      expect(fetch).toHaveBeenCalledOnce();
      const [url, opts] = fetch.mock.calls[0];
      expect(url).toBe("https://glance.sh/v1/renders/abc");
      expect(opts.method).toBe("GET");
      expect(opts.headers["Authorization"]).toBe("Bearer test-key-123");
      expect(result).toEqual(meta);
    });

    it("throws on 404", async () => {
      const fetch = mockFetch(404, {
        error: { code: "NOT_FOUND", message: "Render not found" },
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      await expect(client.status("missing")).rejects.toThrow(
        "NOT_FOUND: Render not found",
      );
    });
  });

  describe("revoke", () => {
    it("sends DELETE /v1/renders/:id with auth", async () => {
      const fetch = mockFetch(200, {
        id: "abc",
        revokedAt: "2026-02-26T12:00:00.000Z",
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      const result = await client.revoke("abc");

      expect(fetch).toHaveBeenCalledOnce();
      const [url, opts] = fetch.mock.calls[0];
      expect(url).toBe("https://glance.sh/v1/renders/abc");
      expect(opts.method).toBe("DELETE");
      expect(result).toEqual({
        id: "abc",
        revokedAt: "2026-02-26T12:00:00.000Z",
      });
    });

    it("throws on already-revoked (410)", async () => {
      const fetch = mockFetch(410, {
        error: { code: "ALREADY_REVOKED", message: "Render already revoked" },
      });
      const client = new GlanceClient({ baseUrl, apiKey, fetch });

      await expect(client.revoke("abc")).rejects.toThrow(
        "ALREADY_REVOKED: Render already revoked",
      );
    });
  });
});
