---
status: completed
started: 2026-02-27
completed: 2026-02-28
---

# Task: Contribute required tonic server/network primitives upstream

## Description
Add missing Tonic runtime wrappers required for strict tonic-only HTTP serving (listener/request/response primitives) and document their deterministic contracts.

## Background
Strict tonic-only remote serving is blocked until server-side primitives are available in Tonic runtime.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- /home/mobrienv/projects/tonic/src/interop/system.rs
- /home/mobrienv/projects/tonic/docs/system-stdlib.md

## Technical Requirements
1. Define and implement Rust-backed server wrapper primitives in Tonic runtime.
2. Expose tonic stdlib interfaces with deterministic error contracts.
3. Add interpreter/native backend parity tests for new primitives.
4. Document usage and constraints in Tonic docs.

## Dependencies
- Access to /home/mobrienv/projects/tonic contributor workflow
- Existing Tonic host interop patterns

## Acceptance Criteria
1. **Server primitives exist and are documented**
   - Given updated tonic runtime
   - When docs/tests are inspected
   - Then serving primitives and contracts are clear

2. **Cross-backend tests pass**
   - Given interpreter and native modes
   - When tests run
   - Then new primitives behave consistently

3. **Glance can depend on upstream commit/PR**
   - Given Glance strict plan
   - When dependency check runs
   - Then required tonic primitives are available by commit/PR reference

## Metadata
- **Complexity**: High
- **Labels**: tonic, upstream, runtime, server
- **Required Skills**: Rust interop design, runtime ABI discipline, contributor docs/testing
