---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Bootstrap tonic-only root application

## Description
Create the tonic-only root app structure (`tonic.toml`, `src/main.tn`, module layout) and define command contract for `share`, `serve`, `status`, and `revoke`.

## Background
The repo currently contains TypeScript implementation artifacts. Strict tonic-only requires a first-class Tonic entrypoint and module boundaries at the repository root.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- /home/mobrienv/projects/tonic/examples/apps/tonicctl/src/tonicctl.tn

**Note:** You MUST read the detailed design document before beginning implementation.

## Technical Requirements
1. Add root `tonic.toml` and `src/main.tn`.
2. Implement deterministic command dispatch skeleton in Tonic.
3. Add stable usage/help output and error messaging.
4. Add tests/fixtures for argument parsing behavior.

## Dependencies
- Tonic toolchain in /home/mobrienv/projects/tonic

## Implementation Approach
1. Scaffold root tonic project files.
2. Implement parser/dispatcher in `main.tn`.
3. Add test fixtures for success and invalid args.

## Acceptance Criteria
1. **Root tonic entrypoint works**
   - Given a clean repo
   - When `tonic run . help` is executed
   - Then usage output is produced with exit success

2. **Invalid args are deterministic**
   - Given unsupported command arguments
   - When command runs
   - Then deterministic error output is returned

3. **Tests cover command parsing**
   - Given parser/dispatcher implementation
   - When tests execute
   - Then success and failure paths pass

## Metadata
- **Complexity**: Medium
- **Labels**: tonic, bootstrap, cli
- **Required Skills**: tonic syntax, command dispatch, test fixtures
