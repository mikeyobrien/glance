---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement Tonic System crypto/token wrappers (Rust-backed)

## Description
Add secure token-generation and HMAC wrappers to Tonic `System` stdlib so Glance can generate unpredictable share ids and private-link signatures without shell dependencies, while delegating cryptographic operations to Rust implementations.

## Background
Glance requires cryptographically strong identifiers and signature checks. Current Tonic primitives do not expose secure random/token and HMAC utilities directly.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tonic-system-primitives-rfc.md
- .ralph/specs/glance-secure-render-share/tasks/task-00a-design-tonic-stdlib-primitives-contributor-rfc.code-task.md
- /home/mobrienv/projects/tonic/src/interop.rs
- /home/mobrienv/projects/tonic/src/interop/system.rs
- /home/mobrienv/projects/tonic/src/runtime.rs

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Add host interop wrapper functions for secure token generation (`sys_random_token`) and HMAC (`sys_hmac_sha256_hex`).
2. Implement cryptographic operations in Rust-backed code paths only (e.g., approved Rust crypto crates or stdlib primitives), not in Tonic-layer algorithm code.
3. Optionally add base64url helpers if required by the approved token format contract.
4. Validate all arguments (length bounds, non-empty secrets/messages, type checks) with deterministic diagnostics.
5. Ensure token entropy and encoding satisfy Glance requirement of minimum 128-bit unpredictability.
6. Expose corresponding `System` wrappers in stdlib source.
7. Add tests for deterministic formatting, length constraints, and misuse/error behavior.

## Dependencies
- Primitive API contract from task 00a
- Existing `System` host interop wiring from task 00b
- Vetted Rust cryptographic libraries available to tonic runtime implementation

## Implementation Approach
1. Implement secure random and HMAC wrapper helpers in `src/interop/system.rs` with explicit bounds.
2. Back wrappers with vetted Rust crypto implementations and keep Tonic-layer logic limited to argument validation + marshaling.
3. Register host keys and expose Tonic wrappers via `OPTIONAL_STDLIB_SYSTEM_SOURCE`.
4. Add runtime tests for token shape/length and HMAC deterministic outputs for fixed vectors.
5. Add negative tests for invalid lengths, wrong argument types, and empty inputs.
6. Document expected token/signature usage patterns for downstream Glance code.

## Acceptance Criteria

1. **Secure Token Primitive Meets Entropy Contract**
   - Given valid length arguments
   - When `System.random_token/1` is called repeatedly
   - Then outputs are URL-safe, unique in practical test samples, and satisfy minimum entropy expectations

2. **HMAC Primitive Is Deterministic**
   - Given fixed secret/message inputs
   - When `System.hmac_sha256_hex/2` is called
   - Then output exactly matches known test vectors

3. **Input Validation Is Strict**
   - Given invalid length/type or missing secret/message inputs
   - When crypto primitives are called
   - Then deterministic argument-validation errors are returned

4. **Crypto Path Is Rust-backed Only**
   - Given implementation review and test execution
   - When crypto primitives are invoked
   - Then operations execute through Rust-backed wrappers with no custom Tonic-layer crypto algorithm path

5. **Stdlib Surface Is Available to Tonic Programs**
   - Given a Tonic module using new `System` functions
   - When `tonic check` and runtime execution occur
   - Then calls resolve and execute through host interop without fallback shelling

6. **Unit + Integration Test Coverage Exists**
   - Given the new primitives
   - When tonic test suites run
   - Then cryptographic helper success/failure paths are covered and passing

## Metadata
- **Complexity**: High
- **Labels**: Tonic, Stdlib, Crypto, Security
- **Required Skills**: Rust cryptography primitives, deterministic API contracts, runtime integration testing
