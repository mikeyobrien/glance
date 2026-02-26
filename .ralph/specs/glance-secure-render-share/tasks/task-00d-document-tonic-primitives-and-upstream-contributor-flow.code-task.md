---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Document Tonic primitives and upstream contributor flow

## Description
Finalize contributor-facing docs, parity tracking, and upstream handoff artifacts for newly added Tonic stdlib primitives so Glance can depend on a stable, reviewable upstream foundation.

## Background
Primitive implementation alone is insufficient; contribution quality requires docs, tests, and parity/process updates that make ongoing maintenance and adoption reliable.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tonic-system-primitives-rfc.md
- .ralph/specs/glance-secure-render-share/tasks/task-00b-implement-tonic-system-http-and-input-primitives.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-00c-implement-tonic-system-crypto-token-primitives.code-task.md
- /home/mobrienv/projects/tonic/PARITY.md
- /home/mobrienv/projects/tonic/docs/native-runtime.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Document new `System` stdlib primitives with examples and deterministic error contracts.
2. Update parity/status tracking docs where feature additions are recorded.
3. Add contributor notes for review focus areas (security constraints, diagnostics stability, backend parity).
4. Add end-to-end fixture examples demonstrating Glance-relevant flows (stdin/file/url upload helpers and token signing).
5. Ensure CI gates include tests that protect the new primitive contracts from regression.
6. Capture upstream PR references and temporary vendoring strategy (if merge is pending) in Glance plan docs.

## Dependencies
- Completed primitive implementation tasks (00b, 00c)
- Existing tonic documentation and parity tracking conventions
- CI workflow definitions in tonic repository

## Implementation Approach
1. Update docs with short, concrete examples and strict contract notes for each primitive.
2. Add/refresh parity checklist entries and “last updated” references as needed.
3. Create runtime/cli fixtures that exercise primitive usage from Tonic source.
4. Wire CI test invocation for new fixtures/contracts.
5. Add Glance planning note that records upstream commit/PR dependency explicitly.

## Acceptance Criteria

1. **Documentation Is Actionable**
   - Given a contributor reading docs
   - When they look up new `System` primitives
   - Then they find signatures, example usage, and deterministic error expectations

2. **Parity/Status Tracking Is Updated**
   - Given repository parity/status docs
   - When reviewing recent changes
   - Then newly added primitives are represented in the correct checklist/status sections

3. **Regression Fixtures Exist**
   - Given test fixtures for new primitives
   - When CI executes
   - Then fixture tests validate expected success and failure behavior

4. **Upstream Dependency Is Traceable**
   - Given the Glance plan docs
   - When release planning is reviewed
   - Then upstream tonic PR/commit dependencies are explicitly tracked

5. **Unit + Integration Test Coverage for Docs-Backed Contracts**
   - Given documented primitive contracts
   - When automated tests run
   - Then test assertions match documented behavior and protect against future drift

## Metadata
- **Complexity**: Medium
- **Labels**: Tonic, Documentation, Contributor Workflow, Parity
- **Required Skills**: Technical writing, test fixture design, CI integration, contributor process hygiene
