import { Router } from "express";
import type { Config } from "@glance/contracts";
import { render, wrapInShell } from "@glance/renderer";
import { FileStore } from "../storage.js";
import { securityHeaders } from "../security-headers.js";

export function viewRouter(config: Config, store: FileStore): Router {
  const router = Router();

  router.get("/:id", securityHeaders, (req, res) => {
    void handleView(req, res, store);
  });

  return router;
}

async function handleView(
  req: import("express").Request,
  res: import("express").Response,
  store: FileStore,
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

  // --- Load raw content ---
  const raw = await store.readRaw(id);
  if (!raw) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Render content not found" },
    });
    return;
  }

  // --- Render and serve ---
  const { html } = render(raw, meta.contentType);
  const page = wrapInShell(html);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(page);
}
