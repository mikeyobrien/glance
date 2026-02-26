import { Router } from "express";
import { CreateRenderRequestSchema } from "@glance/contracts";
import type { Config, RenderMetadata } from "@glance/contracts";
import { generateId } from "../id.js";
import { FileStore } from "../storage.js";

export function rendersRouter(config: Config, store: FileStore): Router {
  const router = Router();

  router.post("/", (req, res) => {
    void handleCreate(req, res, config, store);
  });

  return router;
}

async function handleCreate(
  req: import("express").Request,
  res: import("express").Response,
  config: Config,
  store: FileStore,
): Promise<void> {
  // --- Validate request body ---
  const parsed = CreateRenderRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join("."),
      issue: issue.message,
    }));
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request body",
        details,
      },
    });
    return;
  }

  const { content, contentType, ttlSeconds } = parsed.data;
  const isPrivate = parsed.data.private;

  // --- Check payload size ---
  const contentBytes = Buffer.byteLength(content, "utf-8");
  if (contentBytes > config.maxPayloadBytes) {
    res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: `Content size ${contentBytes} bytes exceeds limit of ${config.maxPayloadBytes} bytes`,
      },
    });
    return;
  }

  // --- Generate ID and compute timestamps ---
  const id = generateId();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

  // --- Build metadata ---
  const meta: RenderMetadata = {
    id,
    ownerKeyId: config.apiKey,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    contentType,
    mode: isPrivate ? "private" : "public",
    sizeBytes: contentBytes,
    revokedAt: null,
  };

  // --- Persist ---
  try {
    await store.createRender(id, content, meta);
  } catch (err) {
    res.status(500).json({
      error: {
        code: "STORAGE_ERROR",
        message: "Failed to persist render",
      },
    });
    return;
  }

  // --- Build URL ---
  const baseUrl = config.baseUrl.replace(/\/$/, "");
  const url = `${baseUrl}/p/${id}`;

  res.status(201).json({
    id,
    url,
    expiresAt: expiresAt.toISOString(),
  });
}
