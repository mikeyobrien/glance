import type { RenderMetadata } from "@glance/contracts";

export interface UploadParams {
  content: string;
  contentType: string;
  ttlSeconds: number;
  private?: boolean;
  burnAfterRead?: boolean;
}

export interface UploadResult {
  id: string;
  url: string;
  expiresAt: string;
}

export interface RevokeResult {
  id: string;
  revokedAt: string;
}

interface ClientOptions {
  baseUrl: string;
  apiKey: string;
  fetch?: typeof globalThis.fetch;
}

/**
 * HTTP client for the Glance API.
 * Accepts an injectable fetch for testing.
 */
export class GlanceClient {
  private baseUrl: string;
  private apiKey: string;
  private fetch: typeof globalThis.fetch;

  constructor(opts: ClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.apiKey = opts.apiKey;
    this.fetch = opts.fetch ?? globalThis.fetch;
  }

  async upload(params: UploadParams): Promise<UploadResult> {
    const res = await this.fetch(`${this.baseUrl}/v1/renders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      await this.throwApiError(res);
    }

    return (await res.json()) as UploadResult;
  }

  async status(id: string): Promise<RenderMetadata> {
    const res = await this.fetch(`${this.baseUrl}/v1/renders/${id}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
      },
    });

    if (!res.ok) {
      await this.throwApiError(res);
    }

    return (await res.json()) as RenderMetadata;
  }

  async revoke(id: string): Promise<RevokeResult> {
    const res = await this.fetch(`${this.baseUrl}/v1/renders/${id}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
      },
    });

    if (!res.ok) {
      await this.throwApiError(res);
    }

    return (await res.json()) as RevokeResult;
  }

  private async throwApiError(res: Response): Promise<never> {
    let errorMsg: string;
    try {
      const body = await res.json() as { error?: { code?: string; message?: string } };
      if (body.error?.code && body.error?.message) {
        errorMsg = `${body.error.code}: ${body.error.message}`;
      } else {
        errorMsg = `API error: ${res.status}`;
      }
    } catch {
      errorMsg = `API error: ${res.status}`;
    }
    throw new Error(errorMsg);
  }
}
