---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement tonic-only security guardrails

## Description
Add tonic-native security controls for API key handling, signature generation/verification, burn-after-read, and strict policy validation.

## Background
Security controls must exist before public serving paths are enabled.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-tonic-only/tasks/task-03-tonic-render-storage-core.code-task.md

## Technical Requirements
1. Use Rust-backed wrappers (`System.random_token`, `System.hmac_sha256_hex`) for id/signature flows.
2. Enforce deterministic auth/token validation paths.
3. Implement burn-after-read and bounded TTL policies.
4. Add structured security/audit event output without leaking content.

## Dependencies
- Task 03 storage lifecycle
- Rust-backed crypto wrappers in Tonic runtime

## Acceptance Criteria
1. **Crypto path uses wrappers only**
   - Given security flows
   - When token/signature operations run
   - Then only Rust-backed wrappers are used

2. **Auth/signature checks are deterministic**
   - Given valid and invalid inputs
   - When checks execute
   - Then policy outcomes are stable and testable

3. **Security tests pass**
   - Given guardrail implementation
   - When tests run
   - Then auth, signature, ttl, burn-after-read scenarios pass

## Metadata
- **Complexity**: High
- **Labels**: tonic, security, auth
- **Required Skills**: security modeling, deterministic diagnostics, wrapper-based crypto integration
