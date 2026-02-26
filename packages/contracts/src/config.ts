import { z } from "zod";

export const ConfigSchema = z.object({
  apiKey: z.string().min(1, "apiKey is required"),
  baseUrl: z.string().url("baseUrl must be a valid URL"),
  maxPayloadBytes: z
    .number()
    .int()
    .min(1024, "maxPayloadBytes must be at least 1024")
    .max(10_485_760, "maxPayloadBytes must be at most 10MB")
    .default(2_097_152),
  ttlMinSeconds: z.number().int().min(1).default(60),
  ttlMaxSeconds: z.number().int().min(60).default(604_800),
  port: z.number().int().min(1).max(65535).default(3000),
  storagePath: z.string().default("./data"),
  signingSecret: z.string().min(16, "signingSecret must be at least 16 characters").optional(),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Load config from GLANCE_ prefixed environment variables.
 * Throws with actionable error messages on missing/invalid values.
 */
export function loadConfig(): Config {
  const raw: Record<string, unknown> = {
    apiKey: process.env.GLANCE_API_KEY,
    baseUrl: process.env.GLANCE_BASE_URL,
  };

  // Parse optional numeric env vars
  const numericFields: Array<{ envKey: string; field: string }> = [
    { envKey: "GLANCE_MAX_PAYLOAD_BYTES", field: "maxPayloadBytes" },
    { envKey: "GLANCE_TTL_MIN_SECONDS", field: "ttlMinSeconds" },
    { envKey: "GLANCE_TTL_MAX_SECONDS", field: "ttlMaxSeconds" },
    { envKey: "GLANCE_PORT", field: "port" },
  ];

  for (const { envKey, field } of numericFields) {
    const val = process.env[envKey];
    if (val !== undefined) {
      const num = Number(val);
      if (Number.isNaN(num)) {
        throw new Error(
          `Invalid configuration: ${envKey} must be a number, got "${val}"`,
        );
      }
      raw[field] = num;
    }
  }

  const stringFields: Array<{ envKey: string; field: string }> = [
    { envKey: "GLANCE_STORAGE_PATH", field: "storagePath" },
    { envKey: "GLANCE_SIGNING_SECRET", field: "signingSecret" },
  ];

  for (const { envKey, field } of stringFields) {
    const val = process.env[envKey];
    if (val !== undefined) {
      raw[field] = val;
    }
  }

  const result = ConfigSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => {
        const path = issue.path.join(".");
        const envKey = fieldToEnvKey(path);
        return `  ${envKey}: ${issue.message}`;
      })
      .join("\n");
    throw new Error(`Configuration error:\n${issues}`);
  }

  return result.data;
}

function fieldToEnvKey(field: string): string {
  const mapping: Record<string, string> = {
    apiKey: "GLANCE_API_KEY",
    baseUrl: "GLANCE_BASE_URL",
    maxPayloadBytes: "GLANCE_MAX_PAYLOAD_BYTES",
    ttlMinSeconds: "GLANCE_TTL_MIN_SECONDS",
    ttlMaxSeconds: "GLANCE_TTL_MAX_SECONDS",
    port: "GLANCE_PORT",
    storagePath: "GLANCE_STORAGE_PATH",
    signingSecret: "GLANCE_SIGNING_SECRET",
  };
  return mapping[field] ?? `GLANCE_${field.toUpperCase()}`;
}
