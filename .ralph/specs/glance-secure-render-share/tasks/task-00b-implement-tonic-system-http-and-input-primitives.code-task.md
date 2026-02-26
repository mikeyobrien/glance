---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement Tonic System HTTP and input primitives

## Description
Implement `System` stdlib and host interop primitives for file/stdin ingestion and deterministic HTTP requests so Glance CLI can operate without shelling out to external tools.

## Background
Current Tonic `System` support includes command execution and basic filesystem/env helpers, but lacks direct read/stdi and HTTP client capabilities. Glance depends on these primitives for robust upload and URL-fetch workflows.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tonic-system-primitives-rfc.md
- .ralph/specs/glance-secure-render-share/tasks/task-00a-design-tonic-stdlib-primitives-contributor-rfc.code-task.md
- /home/mobrienv/projects/tonic/src/manifest.rs
- /home/mobrienv/projects/tonic/src/interop.rs
- /home/mobrienv/projects/tonic/src/interop/system.rs

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Add host interop functions for `sys_read_text`, `sys_read_stdin`, and `sys_http_request` with strict argument validation.
2. Expose corresponding `System` stdlib wrappers in Tonic source loading path.
3. Define deterministic HTTP response shape (status, headers, body) using existing RuntimeValue constructs.
4. Enforce HTTP safety policies from the RFC (timeouts, size limits, allowed schemes, deterministic errors).
5. Ensure all new primitives work in interpreter mode and preserve consistent semantics for native backends.
6. Add tests for successful operations and invalid-input/error scenarios.

## Dependencies
- Final primitive contract from task 00a
- Existing host registry and `System` module wiring
- Test harness for parser/runtime/native behavior in tonic repository

## Implementation Approach
1. Extend `src/interop/system.rs` with file/stdin/http host functions and validation helpers.
2. Register new host functions in `src/interop.rs` registry setup.
3. Update `OPTIONAL_STDLIB_SYSTEM_SOURCE` in `src/manifest.rs` to expose Tonic-level functions.
4. Add integration/runtime tests for read_text/read_stdin/http_request contract and deterministic errors.
5. Validate lazy stdlib loading behavior remains deterministic when `System` is referenced.

## Acceptance Criteria

1. **File and STDIN Primitives Work**
   - Given valid file paths or piped stdin input
   - When `System.read_text/1` or `System.read_stdin/0` is called
   - Then Tonic returns deterministic string content without shell invocation

2. **HTTP Primitive Returns Stable Shape**
   - Given a valid HTTP request invocation
   - When `System.http_request/...` executes
   - Then it returns deterministic status/headers/body structure with bounded execution

3. **Input Validation Is Deterministic**
   - Given wrong arity, wrong types, unsupported scheme, or timeout violations
   - When primitives are invoked
   - Then deterministic error messages are produced for tests to assert exactly

4. **Cross-backend Semantics Remain Compatible**
   - Given interpreter and native backend execution paths
   - When primitive tests run across supported modes
   - Then observable behavior and diagnostics remain aligned

5. **Unit + Integration Test Coverage Exists**
   - Given the primitive implementation
   - When tonic tests execute
   - Then success and failure-path tests for all new input/http primitives pass

## Metadata
- **Complexity**: High
- **Labels**: Tonic, Stdlib, Interop, HTTP, CLI Foundations
- **Required Skills**: Rust runtime implementation, host interop contracts, deterministic diagnostics, backend compatibility testing
