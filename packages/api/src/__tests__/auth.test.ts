import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { authMiddleware } from "../auth.js";

function makeApp(apiKey: string) {
  const app = express();
  app.use(authMiddleware(apiKey));
  app.get("/test", (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe("authMiddleware", () => {
  const KEY = "test-secret-key-123";

  it("passes with valid Bearer token", async () => {
    const app = makeApp(KEY);
    const res = await request(app)
      .get("/test")
      .set("Authorization", `Bearer ${KEY}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("rejects missing Authorization header", async () => {
    const app = makeApp(KEY);
    const res = await request(app).get("/test");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects invalid token", async () => {
    const app = makeApp(KEY);
    const res = await request(app)
      .get("/test")
      .set("Authorization", "Bearer wrong-key");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects non-Bearer auth scheme", async () => {
    const app = makeApp(KEY);
    const res = await request(app)
      .get("/test")
      .set("Authorization", `Basic ${KEY}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });
});
