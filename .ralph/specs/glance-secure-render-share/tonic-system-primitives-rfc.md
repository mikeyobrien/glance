# RFC: Tonic `System` stdlib primitives required by Glance

- **Status:** Approved for implementation
- **Owner:** Glance contributor track
- **Last updated:** 2026-02-26
- **Related tasks:** `00a` (this RFC), `00b`, `00c`, `00d`, `01`

## 1) Purpose

Glance requires first-class, deterministic host primitives for:
- local file ingestion
- stdin ingestion
- HTTP requests (without shelling out)
- secure random token generation
- HMAC signing

This RFC defines the contributor-facing API and error contracts so implementation can proceed without interface churn.

---

## 2) Proposed `System` API surface

```tonic
defmodule System do
  def read_text(path) do
    host_call(:sys_read_text, path)
  end

  def read_stdin() do
    host_call(:sys_read_stdin)
  end

  def http_request(method, url, headers, body, opts) do
    host_call(:sys_http_request, method, url, headers, body, opts)
  end

  def random_token(bytes) do
    host_call(:sys_random_token, bytes)
  end

  def hmac_sha256_hex(secret, message) do
    host_call(:sys_hmac_sha256_hex, secret, message)
  end
end
```

### 2.1 Function signatures and return contracts

| Function | Signature | Return value | Notes |
|---|---|---|---|
| `System.read_text/1` | `(path :: string)` | `string` | Reads UTF-8 text file exactly as stored. |
| `System.read_stdin/0` | `()` | `string` | Reads full stdin stream once. Empty stdin returns `""`. |
| `System.http_request/5` | `(method :: string, url :: string, headers :: list(tuple(string, string)), body :: string, opts :: map)` | `map(status: int, headers: list(tuple(string, string)), body: string, final_url: string)` | Deterministic response shape with ordered headers. |
| `System.random_token/1` | `(bytes :: int)` | `string` | Base64url (unpadded) token generated from cryptographically secure random bytes. |
| `System.hmac_sha256_hex/2` | `(secret :: string, message :: string)` | `string` | Lowercase hex digest (64 chars) from HMAC-SHA256. |

### 2.2 Data-shape details (deterministic)

#### `System.http_request/5` input
- `method`: uppercase HTTP method string (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`).
- `url`: absolute URL string.
- `headers`: list of `{name, value}` tuples. Header names are treated case-insensitively for transport, but original order is preserved in output.
- `body`: raw string body. For methods without body, caller passes `""`.
- `opts`: map with atom keys:
  - `:timeout_ms` (int, optional)
  - `:max_response_bytes` (int, optional)
  - `:follow_redirects` (bool, optional)
  - `:max_redirects` (int, optional)

#### `System.http_request/5` output
```tonic
%{
  status: 200,
  headers: [{"content-type", "text/html; charset=utf-8"}],
  body: "...",
  final_url: "https://example.com/final"
}
```

- Output keys are atom keys.
- `headers` contains lowercase header names for deterministic matching.
- `final_url` reflects redirect resolution (or original URL if no redirect).

---

## 3) Deterministic diagnostics catalog

Error messages MUST remain stable and exact-match testable.

### 3.1 Common argument validation style
- Wrong arity: `"<fn> expects exactly <n> argument[s], found <actual>"`
- Wrong type: `"<fn> expects <type> argument <index>; found <kind>"`
- Missing arg (if internal helper path): `"<fn> missing required argument <index>"`

### 3.2 Per-function required diagnostics

| Function | Condition | Deterministic error text |
|---|---|---|
| `sys_read_text` | non-string path | `sys_read_text expects string argument 1; found <kind>` |
| `sys_read_text` | read failure | `sys_read_text failed for '<path>': <io error>` |
| `sys_read_stdin` | read failure | `sys_read_stdin failed: <io error>` |
| `sys_http_request` | invalid method value | `sys_http_request invalid method: <value>` |
| `sys_http_request` | invalid URL parse | `sys_http_request invalid url: <value>` |
| `sys_http_request` | unsupported scheme | `sys_http_request unsupported url scheme: <scheme>` |
| `sys_http_request` | timeout out of range | `sys_http_request timeout_ms out of range: <value>` |
| `sys_http_request` | response too large | `sys_http_request response exceeded max_response_bytes: <limit>` |
| `sys_http_request` | transport error | `sys_http_request failed: <transport error>` |
| `sys_random_token` | byte length out of range | `sys_random_token bytes out of range: <value>` |
| `sys_hmac_sha256_hex` | empty secret | `sys_hmac_sha256_hex secret must not be empty` |
| `sys_hmac_sha256_hex` | empty message | `sys_hmac_sha256_hex message must not be empty` |

> `<kind>` must use existing `host_value_kind` labels (`int`, `float`, `bool`, `nil`, `string`, `atom`, `result`, `tuple`, `map`, `keyword`, `list`, `range`, `function`).

---

## 4) HTTP security constraints

`System.http_request/5` MUST enforce these host-level limits:

1. **Allowed schemes**
   - Allowed: `https`, `http`
   - Rejected: all others (`file`, `ftp`, `ws`, `wss`, etc.)

2. **Timeout policy**
   - Default `timeout_ms`: `30_000`
   - Minimum: `100`
   - Maximum: `120_000`

3. **Redirect policy**
   - Default: `follow_redirects = true`
   - Default cap: `max_redirects = 3`
   - Maximum cap: `5`
   - Reject redirect chains beyond configured cap deterministically.

4. **Response-size policy**
   - Default `max_response_bytes`: `2_097_152` (2 MiB)
   - Maximum allowed cap: `8_388_608` (8 MiB)
   - Abort reads once cap is exceeded and return deterministic size error.

5. **Deterministic request shape checks**
   - Header tuple entries must be exactly `{string, string}`.
   - `opts` may contain only documented keys.

---

## 5) Cross-backend behavior requirements

All backends MUST expose the same observable behavior and diagnostics.

| Primitive | Interpreter | C backend | LLVM backend | Parity requirement |
|---|---|---|---|---|
| `read_text/1` | Uses host interop | Uses host interop ABI | Uses host interop ABI | Same output + same error strings |
| `read_stdin/0` | Uses host interop | Uses host interop ABI | Uses host interop ABI | Same one-shot stdin behavior |
| `http_request/5` | Uses host interop | Uses host interop ABI | Uses host interop ABI | Same response map shape and limits |
| `random_token/1` | Uses host interop | Uses host interop ABI | Uses host interop ABI | Same format + length contract |
| `hmac_sha256_hex/2` | Uses host interop | Uses host interop ABI | Uses host interop ABI | Same digest bytes/output hex |

Implementation note: all logic for I/O, networking, and crypto remains in Rust host wrappers; backend differences are transport-only.

---

## 6) Crypto boundary (non-negotiable)

- `System.random_token/1` and `System.hmac_sha256_hex/2` are **wrapper-only APIs**.
- Tonic-layer code must perform only argument validation and marshaling.
- Cryptographic operations must execute in Rust-backed host functions only.
- No custom token RNG, hashing, or HMAC algorithm implementation in Tonic codegen/runtime language layer.

---

## 7) Migration strategy for Glance tasks

1. **Task 00b** implements `read_text`, `read_stdin`, `http_request` host + stdlib wiring using this RFC.
2. **Task 00c** implements `random_token`, `hmac_sha256_hex` host + stdlib wiring using this RFC.
3. **Task 00d** updates Tonic docs/parity and links upstream PR/commit IDs.
4. **Task 01+** consumes finalized API contracts from this RFC for CLI/API integration.

Temporary vendoring rule (if upstream merge is pending):
- Pin Glance to explicit Tonic commit hash containing these primitives.
- Track upstream PR link in Glance plan/docs until merge completes.

---

## 8) Required tests (to be implemented in 00b/00c/00d)

### 8.1 `read_text/1`
- Success: existing UTF-8 file returns exact content.
- Failure: missing file returns deterministic `failed for` message.
- Failure: wrong arg type returns deterministic type error.

### 8.2 `read_stdin/0`
- Success: piped input returns exact string.
- Success: empty stdin returns `""`.
- Failure: arity mismatch deterministic.

### 8.3 `http_request/5`
- Success: basic `GET` returns map with `status`, `headers`, `body`, `final_url`.
- Success: redirect handling respects cap.
- Failure: invalid URL/scheme/method each has deterministic message.
- Failure: timeout range violations deterministic.
- Failure: response limit exceeded deterministic.
- Failure: invalid header tuple or invalid opts key deterministic.

### 8.4 `random_token/1`
- Success: output is base64url characters only.
- Success: output length maps correctly from input bytes.
- Failure: bytes below minimum or above maximum deterministic.

### 8.5 `hmac_sha256_hex/2`
- Success: matches known SHA256-HMAC test vectors.
- Failure: empty secret/message deterministic.
- Failure: type mismatch deterministic.

---

## 9) Open issues

- Optional base64url helpers are deferred unless Glance token decoding requires explicit decode primitive.
- If future use cases need non-UTF8 byte APIs, add separate byte-oriented primitives (not part of this RFC).
