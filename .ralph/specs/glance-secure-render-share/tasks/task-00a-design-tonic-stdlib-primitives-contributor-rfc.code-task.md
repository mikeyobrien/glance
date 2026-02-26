---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Design Tonic stdlib primitives contributor RFC for Glance

## Description
Define and lock the contributor-level API contract for new Tonic stdlib primitives needed by Glance so implementation work can proceed without interface churn.

## Background
Glance needs deterministic file/stdin ingestion, HTTP client calls, secure token generation, and HMAC signing from Tonic code. Today these capabilities require shell-based workarounds. A clear RFC is required before implementing host/runtime changes across backends.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- /home/mobrienv/projects/tonic/src/manifest.rs
- /home/mobrienv/projects/tonic/src/interop.rs
- /home/mobrienv/projects/tonic/src/interop/system.rs
- /home/mobrienv/projects/tonic/docs/native-runtime.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Specify stdlib function signatures and return contracts for:
   - `System.read_text/1`
   - `System.read_stdin/0`
   - `System.http_request/5` (or equivalent deterministic shape)
   - `System.random_token/1`
   - `System.hmac_sha256_hex/2`
2. Define deterministic error messages and invalid-argument diagnostics aligned with existing Tonic style.
3. Define cross-backend behavior expectations (interpreter, C backend, LLVM backend) for each primitive.
4. Define security constraints for HTTP requests (allowed schemes, timeout defaults/max, redirect policy, max response size).
5. Specify that cryptographic behavior must be implemented via Rust host-wrapper primitives only (no custom crypto algorithms in Tonic-layer code).
6. Define migration strategy for Glance tasks that will consume these primitives.

## Dependencies
- Existing `System` stdlib module wiring in `src/manifest.rs`
- Existing host interop registry and diagnostics conventions
- Contributor workflow for tonic task files and parity/checklist updates

## Implementation Approach
1. Draft contributor RFC markdown under the Glance planning folder with exact function signatures and examples.
2. Validate signature ergonomics against current Tonic syntax and data model limitations.
3. Add a compatibility matrix for interpreter/native backend behavior.
4. Define Rust wrapper boundaries for crypto primitives (input/output contract only; no Tonic-layer crypto logic).
5. Add deterministic error string catalog so tests can assert exact outputs.
6. Link Glance task dependencies to the finalized primitive contract.

## Acceptance Criteria

1. **Primitive API Contract Is Explicit**
   - Given the contributor RFC
   - When engineers review required primitives
   - Then each function has explicit signature, return shape, and error behavior

2. **Security Constraints Are Defined Upfront**
   - Given the HTTP primitive design
   - When security review is performed
   - Then request limits, timeout policy, and scheme restrictions are documented

3. **Cross-backend Expectations Are Testable**
   - Given the RFC compatibility matrix
   - When backend implementers execute the plan
   - Then interpreter and native behavior requirements are unambiguous

4. **Glance Plan Integration Is Complete**
   - Given existing Glance task files
   - When dependencies are reviewed
   - Then downstream tasks reference the primitive RFC as an implementation prerequisite

5. **Crypto Wrapper Boundary Is Explicit**
   - Given the RFC crypto sections
   - When contributors review implementation constraints
   - Then it is explicit that crypto is Rust-backed wrapper logic with no custom Tonic-layer crypto implementation

6. **Unit Test Requirements Are Identified**
   - Given each proposed primitive
   - When test planning is read
   - Then deterministic success and failure cases are specified for automated tests

## Metadata
- **Complexity**: Medium
- **Labels**: Tonic, Stdlib, Contributor, Design
- **Required Skills**: Language/runtime API design, security review, deterministic diagnostics
