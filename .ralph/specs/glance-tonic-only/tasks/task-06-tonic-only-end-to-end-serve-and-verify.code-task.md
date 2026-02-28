---
status: completed
started: 2026-02-27
completed: 2026-02-28
---

# Task: Complete tonic-only end-to-end serving and verification

## Description
Wire tonic-only command/runtime modules into a full serve+share lifecycle and validate remote accessibility on 0.0.0.0 with end-to-end tests.

## Background
After server primitives and core modules are complete, the final step is proving strict tonic-only product behavior end-to-end.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-tonic-only/tasks/task-04-tonic-security-guards.code-task.md
- .ralph/specs/glance-tonic-only/tasks/task-05-upstream-tonic-server-primitives.code-task.md

## Technical Requirements
1. Implement `serve` command bound to configurable host/port (`0.0.0.0` support).
2. Expose create/view/revoke flows using tonic-only modules.
3. Run full e2e scenarios and publish deterministic verification report.
4. Ensure no Node/TypeScript runtime is required in final execution path.

## Dependencies
- Tasks 01-05 complete

## Acceptance Criteria
1. **Remote serving works**
   - Given `serve --host 0.0.0.0 --port <port>`
   - When clients access from LAN
   - Then share pages and lifecycle endpoints are reachable

2. **Strict tonic-only execution path holds**
   - Given end-to-end run
   - When process tree/runtime deps are inspected
   - Then no Node runtime is required for product behavior

3. **E2E verification is documented**
   - Given final implementation
   - When verification report is reviewed
   - Then all core scenarios and security checks are covered and passing

## Metadata
- **Complexity**: High
- **Labels**: tonic, e2e, serve, verification
- **Required Skills**: integration testing, operational validation, tonic runtime integration
