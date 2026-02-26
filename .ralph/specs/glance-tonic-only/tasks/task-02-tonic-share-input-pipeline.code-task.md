---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement tonic-only share input pipeline

## Description
Implement tonic command flow to ingest content from file, stdin, or URL and normalize into a strict payload model.

## Background
Strict tonic-only still supports ergonomic CLI inputs. This depends on Tonic System wrappers rather than Node tooling.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-tonic-only/tasks/task-01-bootstrap-tonic-only-root-app.code-task.md
- /home/mobrienv/projects/tonic/docs/system-stdlib.md

## Technical Requirements
1. Support file input via `System.read_text/1`.
2. Support stdin input via `System.read_stdin/0`.
3. Support URL ingestion via `System.http_request/5` (client-side fetch behavior).
4. Implement deterministic content-type inference and validation.
5. Enforce payload/ttl bounds in tonic-layer validation.

## Dependencies
- Task 01 command scaffold
- Tonic System wrappers already available

## Acceptance Criteria
1. **File/stdin/url modes work**
   - Given each input source mode
   - When `share` command executes
   - Then normalized payload is produced deterministically

2. **Invalid inputs fail clearly**
   - Given missing file, invalid URL, or bad type
   - When command executes
   - Then deterministic errors are returned

3. **Tests cover normalization**
   - Given input pipeline implementation
   - When tests execute
   - Then mode and validation coverage passes

## Metadata
- **Complexity**: High
- **Labels**: tonic, input, validation
- **Required Skills**: tonic stdlib wrappers, validation design, fixture testing
