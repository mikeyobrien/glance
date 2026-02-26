# Glance Implementation Context

## Goal
Build Glance: secure one-off HTML/text/markdown rendering + remote sharing.

## Execution Order
1. Contribute required Tonic stdlib primitives first (tasks `00a` → `00d`).
2. Implement Glance app/runtime tasks (`01` → `06`).

## Key Constraints
- Crypto/signing/token logic must be wrappers around Rust implementations.
- Do not implement cryptographic algorithms in Tonic-layer code.
- Preserve deterministic diagnostics and tests.
- Keep changes incremental and verifiable.

## Primary References
- `design.md`
- `tasks/*.code-task.md`
- `/home/mobrienv/projects/tonic` for upstream contributor work
