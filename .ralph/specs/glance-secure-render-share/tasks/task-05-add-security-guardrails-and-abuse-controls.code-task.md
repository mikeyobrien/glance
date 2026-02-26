---
status: completed
completed: 2026-02-26
---

# Task: Add security guardrails and abuse controls

## Description
Implement operational security controls around upload/view workflows: authentication boundaries, rate limiting, payload constraints, and private-link protections.

## Background
The product accepts untrusted content and returns publicly shareable links. Without layered controls, abuse and security risk increase rapidly even if rendering is sanitized.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tasks/task-02-implement-render-create-endpoint-and-storage.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-03-implement-sanitized-renderer-and-public-view-endpoint.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Enforce API key authentication on create/status/revoke endpoints with key ownership checks.
2. Add rate limits per API key and per source IP for write operations.
3. Enforce max payload size and bounded TTL policy at API ingress.
4. Implement private-link signature validation for `GET /p/:id` when render mode is private.
5. Add burn-after-read support that atomically invalidates a link after successful first view.
6. Add structured security and abuse audit logs without leaking user content.

## Dependencies
- API endpoints from tasks 02 and 03
- Metadata model supporting mode, revocation state, and burn-after-read flags
- Rust-backed cryptographic signing wrapper primitives from task 00c for private-link tokens

## Implementation Approach
1. Add auth middleware with key parsing, key lookup, and owner scoping helpers.
2. Implement rate limiter abstraction (backed by in-memory or distributed store based on environment).
3. Add TTL and payload policy checks centrally so all write paths share enforcement.
4. Implement signed token utility (HMAC or equivalent) with expiry and constant-time verification.
5. Add burn-after-read lifecycle updates with race-safe state transitions.
6. Add security-focused tests and log assertions.

## Acceptance Criteria

1. **Owner-Scoped API Access**
   - Given an API key that does not own a render id
   - When revoke or status is requested
   - Then the API denies access and does not expose cross-tenant metadata

2. **Rate Limiting and Size Limits Are Enforced**
   - Given repeated create requests or oversized payloads
   - When thresholds are exceeded
   - Then the API returns limit/policy errors and blocks processing

3. **Private Links Require Valid Signature**
   - Given a private render id
   - When `GET /p/:id` is requested without a valid token
   - Then the response is denied; with a valid token, the page is served

4. **Burn-after-read Works Atomically**
   - Given a render created with burn-after-read enabled
   - When the first successful view is served
   - Then subsequent requests fail because the link is marked consumed/revoked

5. **Security Regression Tests Pass**
   - Given the security control implementation
   - When unit/integration tests run
   - Then tests cover auth, rate limits, token validation, and burn-after-read race conditions

## Metadata
- **Complexity**: High
- **Labels**: Security, Abuse Prevention, Auth, Reliability
- **Required Skills**: API security, rate limiting design, cryptographic token handling, concurrent state management
