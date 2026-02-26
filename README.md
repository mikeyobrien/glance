# Glance

Secure one-off HTML/text/markdown rendering and remote sharing.

```
glance report.html --ttl 24h --open --copy
cat notes.md | glance --stdin --type markdown
```

## Architecture

| Package | Description |
|---------|-------------|
| `packages/contracts` | Shared types, validation schemas, config loader |
| `packages/api` | HTTP API service (Express/Hono — task-02+) |
| `packages/renderer` | Markdown → HTML rendering + sanitization (task-03) |
| `cli/` | Tonic CLI app (task-04) |

## Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10
- **Tonic** runtime (for CLI): build from `/home/mobrienv/projects/tonic`

## Setup

```bash
npm install        # install all workspaces
npm run build      # compile TypeScript
npm test           # run test suite
npm run typecheck  # type-check all packages
```

## Environment Variables

The API service reads configuration from `GLANCE_` prefixed env vars.
Missing required vars cause a clear startup error.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GLANCE_API_KEY` | ✅ | — | API key for upload/revoke auth |
| `GLANCE_BASE_URL` | ✅ | — | Public base URL (e.g. `https://glance.sh`) |
| `GLANCE_PORT` | | `3000` | HTTP listen port |
| `GLANCE_MAX_PAYLOAD_BYTES` | | `2097152` | Max upload size (bytes) |
| `GLANCE_TTL_MIN_SECONDS` | | `60` | Minimum TTL |
| `GLANCE_TTL_MAX_SECONDS` | | `604800` | Maximum TTL (7 days) |
| `GLANCE_STORAGE_PATH` | | `./data` | Local storage directory |

## Package Boundaries

- **`@glance/contracts`** is the single source of truth for request/response shapes, config schemas, and error envelopes. API and renderer import from contracts — never define their own DTOs.
- **`@glance/api`** handles HTTP routing, auth, storage, and delegates to renderer.
- **`@glance/renderer`** is a pure function library — takes content in, returns safe HTML out.
- **`@glance/cli`** is a Tonic app that reads local files/stdin, uploads to the API, and prints the share URL.

## Tonic Contributor Prerequisites

The CLI uses Tonic stdlib primitives (`System.read_text`, `System.http_request`, etc.) contributed upstream. See:
- Tonic docs: `/home/mobrienv/projects/tonic/docs/system-stdlib.md`
- Upstream dep tracking: `.ralph/specs/glance-secure-render-share/upstream-tonic-deps.md`
