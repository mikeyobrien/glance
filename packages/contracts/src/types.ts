import { z } from "zod";

// --- Enums ---

export const ContentType = z.enum(["html", "markdown", "text"]);
export type ContentType = z.infer<typeof ContentType>;

export const RenderMode = z.enum(["public", "private"]);
export type RenderMode = z.infer<typeof RenderMode>;

// --- Request / Response contracts ---

export const CreateRenderRequestSchema = z.object({
  content: z.string().min(1, "content must not be empty"),
  contentType: z
    .string()
    .transform((v) => v.toLowerCase())
    .pipe(ContentType),
  ttlSeconds: z
    .number()
    .int()
    .min(60, "ttlSeconds must be at least 60")
    .max(604_800, "ttlSeconds must be at most 604800 (7 days)"),
  private: z.boolean().default(false),
  burnAfterRead: z.boolean().default(false),
});

export type CreateRenderRequest = z.infer<typeof CreateRenderRequestSchema>;

export const CreateRenderResponseSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  expiresAt: z.string().datetime(),
});

export type CreateRenderResponse = z.infer<typeof CreateRenderResponseSchema>;

// --- Metadata ---

export const RenderMetadataSchema = z.object({
  id: z.string().min(1),
  ownerKeyId: z.string().min(1),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  contentType: ContentType,
  mode: RenderMode,
  sizeBytes: z.number().int().nonnegative(),
  revokedAt: z.string().datetime().nullable(),
  burnAfterRead: z.boolean().default(false),
  consumedAt: z.string().datetime().nullable().default(null),
});

export type RenderMetadata = z.infer<typeof RenderMetadataSchema>;

// --- Error envelope ---

export const ErrorDetailSchema = z.object({
  field: z.string(),
  issue: z.string(),
});

export const ErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.array(ErrorDetailSchema).optional(),
  }),
});

export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;
