import { Router } from "express";
import type { Config } from "@glance/contracts";
import { render, wrapInShell } from "@glance/renderer";
import { FileStore } from "../storage.js";
import { securityHeaders } from "../security-headers.js";
import { verifySignature } from "../signing.js";

export function viewRouter(
  config: Config,
  store: FileStore,
  signingSecret: string,
): Router {
  const router = Router();

  router.get("/:id", securityHeaders, (req, res) => {
    void handleView(req, res, store, signingSecret);
  });

  return router;
}

async function handleView(
  req: import("express").Request,
  res: import("express").Response,
  store: FileStore,
  signingSecret: string,
): Promise<void> {
  const id = req.params.id as string;

  // --- Load metadata ---
  const meta = await store.readMeta(id);
  if (!meta) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Render not found" },
    });
    return;
  }

  // --- Check revocation ---
  if (meta.revokedAt) {
    res.status(410).json({
      error: { code: "REVOKED", message: "This render has been revoked" },
    });
    return;
  }

  // --- Check expiration ---
  if (new Date(meta.expiresAt) <= new Date()) {
    res.status(410).json({
      error: { code: "EXPIRED", message: "This render has expired" },
    });
    return;
  }

  // --- Check burn-after-read consumption ---
  if (meta.burnAfterRead && meta.consumedAt) {
    res.status(410).json({
      error: { code: "CONSUMED", message: "This render has already been viewed" },
    });
    return;
  }

  // --- Private link signature validation ---
  if (meta.mode === "private") {
    const sig = req.query.sig as string | undefined;
    if (!sig) {
      res.status(403).json({
        error: {
          code: "SIGNATURE_REQUIRED",
          message: "This is a private render; a valid signature is required",
        },
      });
      return;
    }
    if (!verifySignature(signingSecret, id, sig)) {
      res.status(403).json({
        error: {
          code: "INVALID_SIGNATURE",
          message: "Invalid or expired signature",
        },
      });
      return;
    }
  }

  // --- Load raw content ---
  const raw = await store.readRaw(id);
  if (!raw) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Render content not found" },
    });
    return;
  }

  // --- Burn-after-read: atomically mark consumed BEFORE serving ---
  if (meta.burnAfterRead && !meta.consumedAt) {
    meta.consumedAt = new Date().toISOString();
    await store.writeMeta(meta);
  }

  // --- Render and serve ---
  const { html } = render(raw, meta.contentType);
  const page = wrapInShell(html);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(page);
}
