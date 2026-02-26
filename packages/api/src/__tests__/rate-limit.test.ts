import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { createRateLimiter, type RateLimitConfig } from "../rate-limit.js";
import type { Request, Response, NextFunction } from "express";

function mockReq(ip: string = "127.0.0.1", apiKey?: string): Partial<Request> {
  return {
    ip,
    headers: apiKey ? { authorization: `Bearer ${apiKey}` } : {},
  };
}

function mockRes(): Partial<Response> & { statusCode: number; body: unknown; _headers: Record<string, string> } {
  const res: Partial<Response> & { statusCode: number; body: unknown; _headers: Record<string, string> } = {
    statusCode: 200,
    body: null,
    _headers: {},
    status(code: number) {
      res.statusCode = code;
      return res as Response;
    },
    json(data: unknown) {
      res.body = data;
      return res as Response;
    },
    setHeader(key: string, value: string) {
      res._headers[key] = value;
      return res as unknown as Response;
    },
  };
  return res;
}

describe("rateLimiter", () => {
  const config: RateLimitConfig = {
    windowMs: 1000,     // 1 second window
    maxRequests: 3,     // 3 requests per window
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    const limiter = createRateLimiter(config);
    const req = mockReq("10.0.0.1");
    const res = mockRes();
    const next = vi.fn();

    limiter(req as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
  });

  it("blocks requests over the limit with 429", () => {
    const limiter = createRateLimiter(config);
    const next = vi.fn();

    for (let i = 0; i < 3; i++) {
      const req = mockReq("10.0.0.1");
      const r = mockRes();
      limiter(req as Request, r as unknown as Response, next);
    }
    expect(next).toHaveBeenCalledTimes(3);

    // 4th request should be blocked
    const req = mockReq("10.0.0.1");
    const res = mockRes();
    limiter(req as Request, res as unknown as Response, next);

    expect(next).toHaveBeenCalledTimes(3); // not called again
    expect(res.statusCode).toBe(429);
    expect((res.body as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
  });

  it("isolates limits per IP", () => {
    const limiter = createRateLimiter(config);
    const next = vi.fn();

    // Exhaust limit for IP A
    for (let i = 0; i < 3; i++) {
      limiter(mockReq("10.0.0.1") as Request, mockRes() as unknown as Response, next);
    }

    // IP B should still be allowed
    const res = mockRes();
    limiter(mockReq("10.0.0.2") as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(4); // 3 from A + 1 from B
  });

  it("resets after window expires", () => {
    const limiter = createRateLimiter(config);
    const next = vi.fn();

    // Exhaust limit
    for (let i = 0; i < 3; i++) {
      limiter(mockReq("10.0.0.1") as Request, mockRes() as unknown as Response, next);
    }

    // Advance past the window
    vi.advanceTimersByTime(1001);

    // Should be allowed again
    const res = mockRes();
    limiter(mockReq("10.0.0.1") as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(4);
  });

  it("also limits by API key (Bearer token)", () => {
    const limiter = createRateLimiter(config);
    const next = vi.fn();

    // Different IPs, same key — should share a limit
    for (let i = 0; i < 3; i++) {
      limiter(
        mockReq(`10.0.0.${i + 1}`, "shared-key") as Request,
        mockRes() as unknown as Response,
        next,
      );
    }

    // 4th request with same key, different IP: blocked
    const res = mockRes();
    limiter(mockReq("10.0.0.99", "shared-key") as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(3);
    expect(res.statusCode).toBe(429);
  });

  it("returns Retry-After header on 429", () => {
    const limiter = createRateLimiter(config);
    const next = vi.fn();
    const headers: Record<string, string> = {};

    for (let i = 0; i < 3; i++) {
      limiter(mockReq("10.0.0.1") as Request, mockRes() as unknown as Response, next);
    }

    const res = {
      ...mockRes(),
      setHeader(key: string, value: string) {
        headers[key] = value;
        return res;
      },
    };

    limiter(mockReq("10.0.0.1") as Request, res as unknown as Response, next);
    expect(headers["Retry-After"]).toBeDefined();
    expect(Number(headers["Retry-After"])).toBeGreaterThan(0);
  });
});
