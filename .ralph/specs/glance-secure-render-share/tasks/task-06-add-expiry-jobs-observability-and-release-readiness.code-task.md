---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Add expiry jobs, observability, and release readiness

## Description
Complete production-readiness work for Glance by implementing expiry cleanup, service observability, and end-to-end quality gates for a reliable first release.

## Background
Core upload/view features are insufficient without lifecycle cleanup and operability. Expired content must be removed, incidents must be diagnosable, and release criteria must be enforceable in CI.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tasks/task-02-implement-render-create-endpoint-and-storage.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-03-implement-sanitized-renderer-and-public-view-endpoint.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-05-add-security-guardrails-and-abuse-controls.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Implement scheduled expiry cleanup that removes or tombstones expired renders and associated objects.
2. Add structured logs, baseline metrics (create/view/revoke latency, error rates), and health endpoints.
3. Add CI gates for lint, unit tests, integration tests, and security regression suite.
4. Add an end-to-end smoke test that verifies create → view → revoke lifecycle.
5. Document operational runbook: key rotation, incident triage, and cleanup job recovery.
6. Ensure release artifacts include CLI package build and API deployable bundle.

## Dependencies
- Completed create/view/revoke endpoints from prior tasks
- Storage metadata indexes that can query expired renders efficiently
- CI pipeline and secrets management environment

## Implementation Approach
1. Build cleanup worker/cron job with batched expiry scans and idempotent deletion semantics.
2. Add instrumentation wrappers around critical API and storage paths.
3. Create integration smoke tests against ephemeral test environment.
4. Wire CI pipeline stages and fail-fast behavior on test or security regressions.
5. Document production operations and release checklist.

## Acceptance Criteria

1. **Expired Content Is Cleaned Up**
   - Given renders with `expiresAt` in the past
   - When the cleanup job executes
   - Then expired metadata and objects are removed or marked inaccessible according to policy

2. **Operational Visibility Exists**
   - Given API traffic through create/view/revoke endpoints
   - When telemetry is inspected
   - Then logs and metrics provide latency, error, and volume visibility per endpoint

3. **CI Enforces Quality Gates**
   - Given a pull request with failing tests or lint/security checks
   - When CI runs
   - Then merge is blocked until all required checks pass

4. **Lifecycle Smoke Test Is Green**
   - Given a deployment candidate build
   - When smoke tests run create → view → revoke
   - Then all lifecycle steps succeed and revoked links cannot be viewed

5. **Unit + Integration Coverage for Cleanup and Observability**
   - Given the production-readiness implementation
   - When test suites execute
   - Then cleanup job behavior and telemetry instrumentation are covered by automated tests

## Metadata
- **Complexity**: Medium
- **Labels**: Operations, Observability, CI, Reliability
- **Required Skills**: background job design, observability tooling, CI/CD pipelines, integration testing
