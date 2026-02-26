---
status: completed
started: 2026-02-26
completed: 2026-02-26
---

# Task: Implement sanitized renderer and public view endpoint

## Description
Build the rendering pipeline and public viewer endpoint so uploaded content can be safely displayed as shareable pages. Enforce safe-by-default handling for text, markdown, and untrusted HTML.

## Background
Creation alone is insufficient; the system must produce a secure rendered page at `GET /p/:id`. This is the most security-sensitive read path because it handles potentially malicious user-supplied content.

## Reference Documentation
**Required:**
- Design: .ralph/specs/glance-secure-render-share/design.md

**Additional References (if relevant to this task):**
- .ralph/specs/glance-secure-render-share/tasks/task-02-implement-render-create-endpoint-and-storage.code-task.md
- .ralph/specs/glance-secure-render-share/tasks/task-05-add-security-guardrails-and-abuse-controls.code-task.md

**Note:** You MUST read the detailed design document before beginning implementation. Read additional references as needed for context.

## Technical Requirements
1. Implement renderer module for `text`, `markdown`, and `html` content modes.
2. Convert markdown to HTML and sanitize generated output with a strict allowlist.
3. Sanitize untrusted HTML mode and block active script/event-handler injection vectors.
4. Implement `GET /p/:id` endpoint with checks for existence, expiration, and revocation.
5. Serve rendered HTML shell with strict security headers (CSP, nosniff, referrer policy).
6. Add optional private-link token validation hook for future private mode enforcement.

## Dependencies
- Metadata and content storage from task 02
- Sanitization and markdown rendering libraries
- Shared error envelope contracts from task 01

## Implementation Approach
1. Implement pure renderer functions with deterministic outputs and isolated tests.
2. Add sanitizer policy module with explicit allow/deny behavior and regression fixtures.
3. Build view endpoint that loads metadata + payload, applies renderer, and emits HTML response.
4. Add reusable security headers middleware for rendered pages.
5. Add tests with malicious payload corpus and normal formatting examples.

## Acceptance Criteria

1. **Text and Markdown Render Correctly**
   - Given valid text and markdown payloads
   - When `GET /p/:id` is requested
   - Then users receive readable rendered HTML preserving intended formatting

2. **Untrusted HTML Is Sanitized**
   - Given HTML payloads containing scripts, inline event handlers, or dangerous URLs
   - When rendered output is generated
   - Then unsafe elements/attributes are removed or neutralized before response

3. **Expired or Revoked Shares Are Not Served**
   - Given a render id that is expired or revoked
   - When `GET /p/:id` is requested
   - Then the API returns a non-success response and does not expose stored content

4. **Security Headers Are Present**
   - Given any successful share page response
   - When headers are inspected
   - Then CSP, nosniff, and referrer-policy headers are set according to security policy

5. **Unit and Security Regression Coverage**
   - Given the renderer and viewer implementation
   - When tests execute
   - Then sanitization regression tests and endpoint integration tests pass for safe and malicious samples

## Metadata
- **Complexity**: High
- **Labels**: Rendering, Security, Viewer, Sanitization
- **Required Skills**: Secure HTML handling, markdown processing, HTTP headers, backend integration testing
