# Glance — Strict Tonic-Only Implementation

## Non-negotiable constraint
All product logic must be implemented in Tonic source (`.tn`) and Rust-backed Tonic runtime wrappers.
No TypeScript/Node app code is allowed in the execution path for the shipped product.

## Current state
- Existing TypeScript workspace exists from prior iteration (`packages/*`, `cli/*`).
- Tonic upstream already has wrappers needed for client-side flows:
  - `System.read_text/1`
  - `System.read_stdin/0`
  - `System.http_request/5`
  - `System.random_token/1`
  - `System.hmac_sha256_hex/2`

## Gap to strict tonic-only
Tonic still needs server/runtime primitives to host a full HTTP API purely in Tonic code.

## Architecture target
1. **Tonic app entrypoint** at repo root (`tonic.toml` + `src/main.tn`).
2. **Tonic modules** for CLI parsing, payload validation, rendering, storage lifecycle, and auth/signing.
3. **Rust-backed wrappers only** for low-level crypto/network/system functions.
4. **No Node runtime dependency** in final execution path.

## Delivery phases
- **Phase A**: Tonic-only CLI + local artifact generation + strict contracts.
- **Phase B**: Add upstream Tonic server/network wrappers required for API serving.
- **Phase C**: Implement tonic-only HTTP service + end-to-end validation.

## Acceptance gate
A release candidate passes only if:
- `tonic run .` executes primary flows end-to-end,
- no `node` process is required for product behavior,
- all security-critical operations (token/signature) are Rust-backed wrappers,
- tests pass under tonic-only workflow.