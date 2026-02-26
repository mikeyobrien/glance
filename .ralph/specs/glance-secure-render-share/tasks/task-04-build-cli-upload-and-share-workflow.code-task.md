---
status: in_progress
---

# Task: Build CLI upload and share workflow

## Description
Implement the `glance` CLI command flow for file, stdin, and URL sources, then upload content to the API and return a shareable URL. Include quality-of-life options for open/copy behavior.

## Background
CLI experience is the product surface users will touch first. It must be fast, deterministic, and safe, with clear output and actionable errors.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tasks/task-01-bootstrap-monorepo-and-shared-contracts.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-02-implement-render-create-endpoint-and-storage.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Add CLI command parsing for source inputs: `<file>`, `--stdin`, and `--from-url <url>`.
2. For `--from-url`, fetch content client-side (CLI) and upload bytes rather than having backend fetch remote URLs.
3. Support content type selection (`--type html|markdown|text`) with intelligent default inference.
4. Support metadata flags: `--ttl`, `--private`, `--burn-after-read`.
5. Implement output UX: print URL, optional `--copy` and `--open` behavior.
6. Add `revoke` and `status` subcommands (or equivalent) using authenticated API calls.
7. Return machine-readable output option (e.g., `--json`) for scripting.

## Dependencies
- API endpoint from task 02
- Shared request/response contracts from task 01
- Platform clipboard/browser-open abstractions

## Implementation Approach
1. Implement CLI parser and validate option combinations.
2. Build source ingestion pipeline (file/stdin/url) with clear error messaging and size guardrails.
3. Map CLI flags to API request payload and perform authenticated upload.
4. Add post-upload actions (`--copy`, `--open`) behind explicit flags.
5. Implement revoke/status command paths and consistent output formatting.
6. Add end-to-end CLI tests with mocked API responses and failure cases.

## Acceptance Criteria

1. **File and STDIN Inputs Work**
   - Given a local file path or stdin stream
   - When `glance` is executed
   - Then the CLI uploads the content and prints a valid share URL

2. **URL Input Uses Client-Side Fetch**
   - Given `--from-url` with a reachable URL
   - When the command runs
   - Then the CLI fetches content locally and uploads bytes to API without server-side URL fetch dependency

3. **UX Flags Behave Predictably**
   - Given `--copy`, `--open`, and `--json` options
   - When upload succeeds
   - Then the CLI performs requested side effects and emits output in the expected format

4. **Revocation and Status Are Usable**
   - Given a previously created render id
   - When `glance revoke` or `glance status` is run
   - Then API state changes and status output reflect current render lifecycle

5. **CLI Test Coverage**
   - Given the CLI implementation
   - When test suites run
   - Then tests cover file/stdin/url flows, option validation, API failure handling, and revoke/status behavior

## Metadata
- **Complexity**: Medium
- **Labels**: CLI, DX, Upload, UX
- **Required Skills**: Node CLI development, HTTP client patterns, input stream handling, command parser testing
