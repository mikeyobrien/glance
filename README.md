# Glance (strict tonic-only)

Glance is now on a **strict tonic-only** track.

- Product logic must live in Tonic (`.tn`) + Rust-backed Tonic runtime wrappers.
- Node/TypeScript may remain in repo history, but are **not** the target execution path.

## Current status

A tonic root app scaffold exists:

- `tonic.toml`
- `src/main.tn`
- `src/glance.tn`

Available scaffold commands:

```bash
/home/mobrienv/projects/tonic/target/debug/tonic run . help
/home/mobrienv/projects/tonic/target/debug/tonic run . status
```

## Strict plan

Spec and tasks for the tonic-only implementation are here:

- `.ralph/specs/glance-tonic-only/design.md`
- `.ralph/specs/glance-tonic-only/tasks/`

Task sequence:
1. Bootstrap tonic-only root app
2. Tonic share input pipeline
3. Tonic render/storage core
4. Tonic security guards
5. Upstream Tonic server primitives
6. Tonic-only end-to-end serve + verify

## Constraints

- Crypto/signing must use Rust-backed wrappers (`System.random_token`, `System.hmac_sha256_hex`).
- No custom crypto algorithm implementations in Tonic-layer code.
- Final release must run without Node runtime in product execution path.
