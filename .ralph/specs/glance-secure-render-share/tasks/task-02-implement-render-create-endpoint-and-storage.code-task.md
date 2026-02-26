---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement render creation endpoint and storage persistence

## Description
Implement the API path that accepts uploaded content, validates constraints, stores raw payloads, and persists render metadata. This is the core write-path enabling share links.

## Background
The CLI and any future clients need a stable creation API to submit content for rendering. This endpoint must enforce limits and produce durable IDs while recording expiry and ownership metadata.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tasks/task-00c-implement-tonic-system-crypto-token-primitives.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-01-bootstrap-monorepo-and-shared-contracts.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-03-implement-sanitized-renderer-and-public-view-endpoint.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Add `POST /v1/renders` with API key authentication and strict request validation.
2. Validate `contentType`, `ttlSeconds`, payload size, and optional flags (`private`, `burnAfterRead`).
3. Generate a cryptographically strong share id (minimum 128-bit entropy, URL-safe encoding).
4. Persist raw content in object storage and metadata in a queryable store.
5. Return canonical response with `id`, share `url`, and `expiresAt`.
6. Add structured error codes for validation failures, auth failures, and storage write failures.

## Dependencies
- Shared request/response contracts from task 01
- Object storage client abstraction
- Metadata persistence layer (DB/table abstraction)
- API key validation middleware
- Tonic crypto/token primitives from task 00c when implementing ID/signing helpers in Tonic paths

## Implementation Approach
1. Implement endpoint handler with schema parsing and auth checks first.
2. Add id generation utility (using tonic `System.random_token` when available) and deterministic URL builder based on configured base URL.
3. Write raw payload to storage and metadata in a single transactional flow (or compensating rollback).
4. Return normalized JSON response and map all failures to typed API errors.
5. Add integration tests for success and all key validation/auth/storage failure cases.

## Acceptance Criteria

1. **Valid Upload Creates Share Record**
   - Given a valid API key and payload within limits
   - When `POST /v1/renders` is called
   - Then the API stores content + metadata and returns `id`, `url`, and `expiresAt`

2. **Input Validation Is Strict**
   - Given invalid TTL, unsupported content type, or oversized payload
   - When the create endpoint is called
   - Then the API rejects the request with clear validation error codes and no partial writes

3. **Auth Is Required for Create**
   - Given a missing or invalid API key
   - When `POST /v1/renders` is called
   - Then the API responds with unauthorized status and does not perform storage writes

4. **IDs Are Strong and URL-safe**
   - Given multiple create requests
   - When ids are generated
   - Then ids are unique, unpredictable, and safe for use in path segments

5. **Unit + Integration Test Coverage**
   - Given the create endpoint implementation
   - When running the API test suite
   - Then tests cover success path, auth failures, validation failures, and storage write edge cases

## Metadata
- **Complexity**: High
- **Labels**: API, Storage, Security, Core Flow
- **Required Skills**: Backend API design, object storage integration, transactional error handling, Tonic primitive integration
