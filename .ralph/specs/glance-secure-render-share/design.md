# Glance — Secure one-off rendering and sharing (Tonic-contributor track)

## Problem
Users need a one-command way to share local HTML/text/markdown remotely as a rendered page, without standing up a server manually. The solution must be safe by default and usable from CLI.

## Product shape
- Product name: **Glance**
- Base URL: `https://glance.sh` (placeholder domain)
- Core UX:
  - `glance report.html --ttl 24h --open --copy`
  - `cat notes.md | glance --stdin --type markdown`
  - `glance https://example.com/doc.md --from-url` (URL fetched client-side by CLI, then uploaded)
- Output URL:
  - Public: `https://glance.sh/p/<id>`
  - Private (optional): `https://glance.sh/p/<id>?sig=<token>`

## Architecture direction (updated)
This plan now includes an **upstream Tonic contribution phase** so Glance can be implemented with Tonic-first CLI/runtime ergonomics instead of shell-heavy workarounds.

### Phase 0 — Upstream Tonic stdlib primitives (contributor work)
Contribute primitives to Tonic `System` stdlib + host interop:
1. `System.read_text(path)` — deterministic file ingestion for CLI input.
2. `System.read_stdin()` — piped content ingestion.
3. `System.http_request(method, url, headers, body, opts)` — client-side fetch/upload without shelling out to `curl`.
4. `System.random_token(bytes)` (or equivalent secure random primitive) for high-entropy ids/tokens, implemented as a thin wrapper around Rust crypto-safe RNG.
5. `System.hmac_sha256_hex(secret, message)` for signed-link generation/verification, implemented as a thin wrapper around Rust crypto libraries.
6. Optional helper: `System.base64url_encode` / `System.base64url_decode` if needed by token format.

**Contributor constraints:**
- Preserve deterministic diagnostics and stable error wording patterns used by Tonic.
- Add tests for interpreter/native backends and stdlib lazy-loading behavior.
- Document primitives in Tonic docs and update parity/feature tracking where appropriate.
- Do not implement cryptographic algorithms in Tonic language/runtime logic; expose vetted Rust-backed wrappers only.

### Phase 1 — Glance app implementation (consuming new primitives)
After Phase 0 lands (or is vendored temporarily), implement Glance tasks using Tonic-first flows, especially for CLI ingestion + HTTP submission + signing utilities.

## Security model
1. **Upload-first architecture**: backend stores bytes sent by client; no server-side arbitrary URL fetch in MVP.
2. **Safe-by-default rendering**:
   - `text/plain` rendered as escaped text
   - markdown rendered to HTML then sanitized
   - untrusted HTML sanitized before serve
3. **Strict response hardening**:
   - CSP with restrictive defaults
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: no-referrer`
   - `Cross-Origin-Resource-Policy: same-origin`
4. **Abuse controls**:
   - API key auth for upload/revoke
   - per-key + per-IP rate limits
   - max payload size (e.g., 2 MB MVP)
   - TTL limits and garbage collection
5. **Unpredictable IDs**:
   - minimum 128-bit entropy ids, URL-safe encoding

## Components

### 1) CLI (Tonic app)
- Parses input source: file/stdin/url
- Detects or accepts content type (`--type html|markdown|text`)
- Client-side fetch for `--from-url` via Tonic stdlib HTTP primitive
- Uploads bytes and metadata to API
- Prints URL, optionally opens browser and copies to clipboard
- Supports revoke/status commands

### 2) API service
- `POST /v1/renders` create render
- `GET /p/:id` serve rendered page
- `GET /v1/renders/:id` metadata (authorized)
- `DELETE /v1/renders/:id` revoke (authorized)
- Validates API key, payload size, TTL bounds

### 3) Renderer
- Converts markdown to HTML
- Sanitizes HTML with strict allowlist
- Wraps rendered content in a stable HTML shell
- Emits content with CSP nonce strategy if scripts are needed in future

### 4) Storage
- Object storage for raw payload + normalized rendered output
- Metadata DB/index for id, ttl, owner, privacy mode, revocation status
- Background expiry cleanup job

## Data model (MVP)
- Render
  - `id`
  - `owner_key_id`
  - `created_at`
  - `expires_at`
  - `content_type`
  - `mode` (`public` | `private`)
  - `revoked_at` nullable
  - `size_bytes`
  - `raw_object_key`
  - `rendered_object_key`

## API contract (MVP)

### `POST /v1/renders`
Request:
- headers: `Authorization: Bearer <api-key>`
- json/body:
  - `content` (base64 or raw bytes depending implementation)
  - `contentType`: `html|markdown|text`
  - `ttlSeconds`
  - `private`: boolean
  - `burnAfterRead`: boolean (optional)

Response:
- `id`
- `url`
- `expiresAt`

### `GET /p/:id`
- Validates id exists, not expired, not revoked
- If private, validates signed token
- Returns rendered HTML shell

### `DELETE /v1/renders/:id`
- Auth required
- Owner-only revoke

## Non-goals (MVP)
- No login UI
- No multi-user organizations
- No server-side crawling/scraping
- No JS-heavy untrusted execution mode

## Testing strategy
- Unit tests for parser, sanitizer policy, token creation, TTL validation
- Integration tests for create/view/revoke/expiry lifecycle
- Security regression tests for XSS payload corpus and SSRF guardrails
- CLI e2e tests for file/stdin/url inputs
- Tonic contributor tests for each new stdlib primitive + error paths

## Release criteria
- Safe rendering defaults enforced
- Upload and view p95 latency within agreed budget
- Error messages are actionable
- Public docs include threat model and operational limits
- Tonic primitive contribution merged (or vendored with tracked upstream PR)
- Crypto/signing/token primitives are Rust-backed wrappers (no custom crypto implementation in Tonic code)
