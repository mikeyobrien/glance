# Glance — Upstream Tonic dependency tracking

_Last updated: 2026-02-26_

## Required Tonic primitives

Glance's CLI depends on the following `System` stdlib primitives contributed
to Tonic in Phase 0:

| Primitive | Tonic commit | Status | Glance usage |
|-----------|-------------|--------|-------------|
| `System.read_text/1` | `b5121a3` | ✅ Implemented | CLI: read local file for upload |
| `System.read_stdin/0` | `b5121a3` | ✅ Implemented | CLI: read piped stdin content |
| `System.http_request/5` | `b5121a3` | ✅ Implemented | CLI: POST content to API, fetch from URL |
| `System.random_token/1` | `039fa5f` | ✅ Implemented | API: generate share IDs, API keys |
| `System.hmac_sha256_hex/2` | `039fa5f` | ✅ Implemented | API: signed URL generation/verification |

## Upstream repository

- **Repo:** `/home/mobrienv/projects/tonic` (local; upstream PR pending)
- **Branch:** `main`
- **Documentation:** `docs/system-stdlib.md`
- **Parity tracking:** `PARITY.md` § 9 (System stdlib primitives)

## Vendoring strategy

Until upstream merge completes:

1. **Pin to commit hash** — Glance's `tonic.toml` should pin to the exact Tonic
   commit containing all required primitives (currently `039fa5f` or later).
2. **Track upstream PR** — once a PR is opened against the upstream Tonic repo,
   record the PR number/link below.
3. **Remove pin** — after merge, switch to a released Tonic version.

### Upstream PR status

| PR | Status | Notes |
|----|--------|-------|
| _TBD_ | Not yet opened | Implementation complete, upstream PR pending |

## Test coverage in Tonic

The primitives are protected by 26 tests in the Tonic repo:

- **14 unit tests** in `src/interop.rs` — argument validation, type checking, error messages
- **8 integration tests** in `tests/system_stdlib_http_input_smoke.rs` — read_text, read_stdin, http_request end-to-end
- **4 integration tests** in `tests/system_stdlib_crypto_smoke.rs` — random_token, hmac_sha256_hex end-to-end

CI gates (`native-gates.yml`) include `cargo test` which runs all of the above.

## Risk assessment

- **Low risk:** All primitives use stable Rust crates (`reqwest`, `rand`, `hmac`, `sha2`, `base64`).
- **No Tonic-layer crypto:** Crypto boundary is enforced — Tonic only does validation/marshaling.
- **Error contracts are stable:** All diagnostic messages are exact-match tested.
- **Cross-backend parity:** All primitives execute via host interop, behavior is identical across backends.
