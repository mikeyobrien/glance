---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement tonic-only render and storage core

## Description
Implement tonic-native rendering pipeline (text/markdown/html sanitize policy) and local storage model for share records and rendered artifacts.

## Background
Before network serving, the tonic app must produce deterministic rendered outputs and lifecycle metadata.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-tonic-only/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-tonic-only/tasks/task-02-tonic-share-input-pipeline.code-task.md

## Technical Requirements
1. Implement deterministic render modes: text, markdown, html-sanitized.
2. Create local metadata record format (id, created, expires, mode, status).
3. Persist raw + rendered artifacts under app data directory.
4. Add revoke/expiry state transitions in storage layer.

## Dependencies
- Input payload normalization from task 02
- Rust-backed token/signature wrappers for id generation if needed

## Acceptance Criteria
1. **Rendering modes are deterministic**
   - Given mode-specific content inputs
   - When render core executes
   - Then output matches expected sanitized/rendered shape

2. **Storage persists lifecycle records**
   - Given create/revoke flows
   - When storage writes occur
   - Then metadata and artifact files are consistent

3. **Tests cover render + storage lifecycle**
   - Given implementation
   - When tests run
   - Then create/view/revoke/expiry transitions pass

## Metadata
- **Complexity**: High
- **Labels**: tonic, renderer, storage
- **Required Skills**: deterministic rendering, data lifecycle design, tonic module composition
