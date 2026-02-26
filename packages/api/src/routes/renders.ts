import { Router } from "express";
import { CreateRenderRequestSchema } from "@glance/contracts";
import type { Config, RenderMetadata } from "@glance/contracts";
import { generateId } from "../id.js";
import { FileStore } from "../storage.js";
import { createSignature } from "../signing.js";

export function rendersRouter(
  config: Config,
  store: FileStore,
  signingSecret: string,
): Router {
  const router = Router();

  router.post("/", (req, res) => {
    void handleCreate(req, res, config, store, signingSecret);
  });

  router.get("/:id", (req, res) => {
    void handleStatus(req, res, config, store);
  });

  router.delete("/:id", (req, res) => {
    void handleRevoke(req, res, config, store);
  });

  return router;
}

async function handleCreate(
  req: import("express").Request,
  res: import("express").Response,
  config: Config,
  store: FileStore,
  signingSecret: string,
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

  const { content, contentType, ttlSeconds, burnAfterRead } = parsed.data;
  const isPrivate = parsed.data.private;

  // --- Check TTL against config bounds ---
  if (ttlSeconds < config.ttlMinSeconds || ttlSeconds > config.ttlMaxSeconds) {
    res.status(400).json({
      error: {
        code: "TTL_OUT_OF_BOUNDS",
        message: `ttlSeconds must be between ${config.ttlMinSeconds} and ${config.ttlMaxSeconds}`,
      },
    });
    return;
  }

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
    burnAfterRead: burnAfterRead ?? false,
    consumedAt: null,
  };

  // --- Persist ---
  try {
    await store.createRender(id, content, meta);
  } catch {
    res.status(500).json({
      error: {
        code: "STORAGE_ERROR",
        message: "Failed to persist render",
      },
    });
    return;
  }

  // --- Build URL (include sig for private renders) ---
  const baseUrl = config.baseUrl.replace(/\/$/, "");
  let url = `${baseUrl}/p/${id}`;
  if (isPrivate) {
    const sig = createSignature(signingSecret, id);
    url += `?sig=${sig}`;
  }

  res.status(201).json({
    id,
    url,
    expiresAt: expiresAt.toISOString(),
  });
}

async function handleStatus(
  req: import("express").Request,
  res: import("express").Response,
  config: Config,
  store: FileStore,
): Promise<void> {
  const id = req.params.id as string;
  const meta = await store.readMeta(id);

  if (!meta) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Render not found" },
    });
    return;
  }

  // Owner scoping: only the key that created the render can access it
  if (meta.ownerKeyId !== config.apiKey) {
    res.status(403).json({
      error: { code: "FORBIDDEN", message: "Access denied" },
    });
    return;
  }

  res.status(200).json(meta);
}

async function handleRevoke(
  req: import("express").Request,
  res: import("express").Response,
  config: Config,
  store: FileStore,
): Promise<void> {
  const id = req.params.id as string;
  const meta = await store.readMeta(id);

  if (!meta) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Render not found" },
    });
    return;
  }

  // Owner scoping
  if (meta.ownerKeyId !== config.apiKey) {
    res.status(403).json({
      error: { code: "FORBIDDEN", message: "Access denied" },
    });
    return;
  }

  if (meta.revokedAt) {
    res.status(410).json({
      error: { code: "ALREADY_REVOKED", message: "Render already revoked" },
    });
    return;
  }

  meta.revokedAt = new Date().toISOString();
  await store.writeMeta(meta);

  res.status(200).json({ id, revokedAt: meta.revokedAt });
}
