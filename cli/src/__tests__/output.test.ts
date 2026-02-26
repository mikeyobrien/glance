import { describe, it, expect, vi } from "vitest";
import { formatUploadResult, formatStatus, formatRevoke } from "../output.js";

describe("formatUploadResult", () => {
  const result = {
    id: "abc123",
    url: "https://glance.sh/p/abc123",
    expiresAt: "2026-02-27T00:00:00.000Z",
  };

  it("returns JSON when json=true", () => {
    const output = formatUploadResult(result, { json: true });
    expect(JSON.parse(output)).toEqual(result);
  });

  it("returns human-readable URL when json=false", () => {
    const output = formatUploadResult(result, { json: false });
    expect(output).toContain("https://glance.sh/p/abc123");
    expect(output).toContain("abc123");
  });
});

describe("formatStatus", () => {
  const meta = {
    id: "abc",
    ownerKeyId: "key",
    createdAt: "2026-02-26T00:00:00.000Z",
    expiresAt: "2026-02-27T00:00:00.000Z",
    contentType: "text" as const,
    mode: "public" as const,
    sizeBytes: 42,
    revokedAt: null,
  };

  it("returns JSON when json=true", () => {
    const output = formatStatus(meta, { json: true });
    expect(JSON.parse(output)).toEqual(meta);
  });

  it("returns human-readable status when json=false", () => {
    const output = formatStatus(meta, { json: false });
    expect(output).toContain("abc");
    expect(output).toContain("text");
    expect(output).toContain("public");
  });

  it("shows revoked status when revokedAt is set", () => {
    const revoked = { ...meta, revokedAt: "2026-02-26T12:00:00.000Z" };
    const output = formatStatus(revoked, { json: false });
    expect(output).toContain("revoked");
  });
});

describe("formatRevoke", () => {
  const result = { id: "abc", revokedAt: "2026-02-26T12:00:00.000Z" };

  it("returns JSON when json=true", () => {
    const output = formatRevoke(result, { json: true });
    expect(JSON.parse(output)).toEqual(result);
  });

  it("returns human-readable confirmation when json=false", () => {
    const output = formatRevoke(result, { json: false });
    expect(output).toContain("abc");
    expect(output).toContain("revoked");
  });
});
