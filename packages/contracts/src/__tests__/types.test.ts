import { describe, it, expect } from "vitest";
import {
  CreateRenderRequestSchema,
  CreateRenderResponseSchema,
  RenderMetadataSchema,
  ErrorEnvelopeSchema,
  type CreateRenderRequest,
  type CreateRenderResponse,
  type RenderMetadata,
  type ErrorEnvelope,
  ContentType,
  RenderMode,
} from "../index.js";

describe("CreateRenderRequest", () => {
  it("accepts a valid minimal request", () => {
    const input = {
      content: "SGVsbG8gV29ybGQ=",
      contentType: "text",
      ttlSeconds: 3600,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.private).toBe(false);
      expect(result.data.burnAfterRead).toBe(false);
    }
  });

  it("accepts a full request with all optional fields", () => {
    const input: CreateRenderRequest = {
      content: "SGVsbG8=",
      contentType: "markdown",
      ttlSeconds: 86400,
      private: true,
      burnAfterRead: true,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("rejects missing content", () => {
    const input = { contentType: "html", ttlSeconds: 3600 };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects invalid content type", () => {
    const input = {
      content: "data",
      contentType: "pdf",
      ttlSeconds: 3600,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects empty content", () => {
    const input = {
      content: "",
      contentType: "text",
      ttlSeconds: 3600,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects ttlSeconds below 60", () => {
    const input = {
      content: "data",
      contentType: "text",
      ttlSeconds: 10,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("rejects ttlSeconds above 7 days", () => {
    const input = {
      content: "data",
      contentType: "text",
      ttlSeconds: 604801,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("coerces content type to lowercase", () => {
    const input = {
      content: "data",
      contentType: "HTML",
      ttlSeconds: 3600,
    };
    const result = CreateRenderRequestSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.contentType).toBe("html");
    }
  });
});

describe("CreateRenderResponse", () => {
  it("validates a well-formed response", () => {
    const input = {
      id: "abc123",
      url: "https://glance.sh/p/abc123",
      expiresAt: "2026-03-01T00:00:00Z",
    };
    const result = CreateRenderResponseSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("rejects missing url", () => {
    const input = {
      id: "abc123",
      expiresAt: "2026-03-01T00:00:00Z",
    };
    const result = CreateRenderResponseSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("RenderMetadata", () => {
  it("validates complete metadata", () => {
    const input: RenderMetadata = {
      id: "render-123",
      ownerKeyId: "key-456",
      createdAt: "2026-02-26T01:00:00Z",
      expiresAt: "2026-02-27T01:00:00Z",
      contentType: "markdown",
      mode: "public",
      sizeBytes: 2048,
      revokedAt: null,
    };
    const result = RenderMetadataSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("accepts private mode", () => {
    const input = {
      id: "r1",
      ownerKeyId: "k1",
      createdAt: "2026-02-26T01:00:00Z",
      expiresAt: "2026-02-27T01:00:00Z",
      contentType: "html",
      mode: "private",
      sizeBytes: 100,
      revokedAt: null,
    };
    const result = RenderMetadataSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("rejects invalid mode", () => {
    const input = {
      id: "r1",
      ownerKeyId: "k1",
      createdAt: "2026-02-26T01:00:00Z",
      expiresAt: "2026-02-27T01:00:00Z",
      contentType: "html",
      mode: "unlisted",
      sizeBytes: 100,
      revokedAt: null,
    };
    const result = RenderMetadataSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("ErrorEnvelope", () => {
  it("validates a minimal error", () => {
    const input = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Content type is required",
      },
    };
    const result = ErrorEnvelopeSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("validates an error with details", () => {
    const input = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request",
        details: [
          { field: "contentType", issue: "must be html, markdown, or text" },
        ],
      },
    };
    const result = ErrorEnvelopeSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("rejects missing code", () => {
    const input = {
      error: { message: "Something broke" },
    };
    const result = ErrorEnvelopeSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("ContentType enum", () => {
  it("has exactly three values", () => {
    expect(ContentType.options).toEqual(["html", "markdown", "text"]);
  });
});

describe("RenderMode enum", () => {
  it("has exactly two values", () => {
    expect(RenderMode.options).toEqual(["public", "private"]);
  });
});
