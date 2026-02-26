---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Bootstrap Glance workspace and shared contracts (Tonic-first)

## Description
Set up the initial Glance project structure for a secure render-and-share service with a CLI and API. Define shared types and configuration boundaries early so later tasks can implement features against stable contracts.

## Background
The product requires coordinated development across CLI, API, and renderer modules. Without shared contracts, teams will drift on payload shape, TTL semantics, and URL formats, causing avoidable rework.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tonic-system-primitives-rfc.md
- .ralph/specs/glance-secure-render-share/tasks/task-00a-design-tonic-stdlib-primitives-contributor-rfc.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-00d-document-tonic-primitives-and-upstream-contributor-flow.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-02-implement-render-create-endpoint-and-storage.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-04-build-cli-upload-and-share-workflow.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Create repository workspace layout for a Tonic-first CLI app, API service, renderer module, and shared contract package.
2. Define shared request/response contracts for `CreateRenderRequest`, `CreateRenderResponse`, `RenderMetadata`, and a stable error envelope format.
3. Add centralized config loading for environment variables with schema validation (API keys, max payload size, TTL bounds, base URL).
4. Establish linting, formatting, and test runner configuration with scripts usable by both local development and CI.
5. Add a short developer README describing package boundaries, Tonic contributor prerequisites, and local run commands.

## Dependencies
- Tonic toolchain and contributor workflow in `/home/mobrienv/projects/tonic`
- Shared contract schema tooling selected for the workspace
- Existing design decisions in the detailed design document
- Tonic stdlib primitive contributor track (`task-00a` to `task-00d`)

## Implementation Approach
1. Scaffold workspace layout for Tonic CLI, API service, renderer module, and shared contracts.
2. Add a shared contracts package/module for DTOs, constants, and validation schemas.
3. Implement config schema validation and fail-fast startup behavior.
4. Wire baseline lint/test scripts and verify all packages compile with no runtime code yet.
5. Document local developer workflow for running Tonic CLI and API service together.

## Acceptance Criteria

1. **Workspace Bootstraps Cleanly**
   - Given a fresh clone of the repository
   - When `install`, `build`, and `test` scripts are executed
   - Then all workspace modules initialize successfully with no missing-script or missing-config errors

2. **Shared Contracts Are Reusable**
   - Given API and CLI code importing shared DTOs
   - When type-checking and contract validation run
   - Then both modules compile/validate using the same request/response contract definitions

3. **Configuration Validation Is Enforced**
   - Given a required environment variable is absent or malformed
   - When API startup is attempted
   - Then startup fails with a clear configuration error message

4. **Developer Onboarding Clarity**
   - Given a new contributor reading project docs
   - When they follow the setup and run instructions
   - Then they can run lint/build/test successfully without guessing hidden steps

5. **Unit Test Coverage for Config and Contract Guards**
   - Given the bootstrap implementation
   - When the test suite runs
   - Then unit tests validate config schema behavior and shared contract parsing paths

## Metadata
- **Complexity**: Medium
- **Labels**: Platform, Monorepo, Contracts, Tooling
- **Required Skills**: Tonic language workflow, workspace tooling, schema validation, test harness setup
