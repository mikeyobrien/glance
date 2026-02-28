# Glance (strict tonic-only)

Glance is a **Tonic-first secure share tool** for text/markdown/HTML snippets.

Current direction is strict tonic-only execution:
- Product logic lives in `.tn` files.
- Security-sensitive crypto primitives use Rust-backed `System.*` wrappers.
- Legacy Node/TypeScript code remains in repo history, but is not the target runtime path.

---

## Quick start

```bash
cd /home/mobrienv/projects/glance

# If tonic is on PATH, use: TONIC=tonic
TONIC=/home/mobrienv/projects/tonic/target/debug/tonic

$TONIC run . help
$TONIC run . status
```

---

## Requirements

- Linux (current dev target)
- Python 3 (used by Tonic scripts in this implementation)
- Tonic binary built locally (default path used in tests):
  - `/home/mobrienv/projects/tonic/target/debug/tonic`

---

## CLI usage

### Share from file

```bash
TONIC=/home/mobrienv/projects/tonic/target/debug/tonic
$TONIC run . share --file fixtures/share-file.md --type markdown --ttl 3600
```

### Share from stdin

```bash
printf 'hello world' | $TONIC run . share --stdin --type text --ttl 3600
```

### Share from URL

```bash
$TONIC run . share --url https://example.com --type html --ttl 3600
```

### Check status for a share ID

```bash
$TONIC run . status glance_<id>
```

### Revoke a share

```bash
$TONIC run . revoke glance_<id>
```

### Burn-after-read

```bash
printf 'one shot' | $TONIC run . share --stdin --type text --ttl 300 --burn
# First read works, second read fails (consumed)
```

---

## Commands

`help`, `status`, `share`, `revoke`, `serve`

### `share` flags

- Source (choose exactly one): `--file <path>` | `--stdin` | `--url <https://...>`
- `--type auto|text|markdown|html` (default: `auto`)
- `--ttl 60|300|900|1800|3600|21600|86400|604800`
- `--burn`

`auto` type resolution:
- `--stdin` -> `markdown`
- `--url` -> `html`
- `--file` -> `text`

---

## Run HTTP server

```bash
TONIC=/home/mobrienv/projects/tonic/target/debug/tonic
$TONIC run . serve --host 0.0.0.0 --port 8890
```

Health endpoint:

```bash
curl http://127.0.0.1:8890/health
# {"status":"ok","mode":"strict_tonic_only"}
```

### LAN access

Bind to `0.0.0.0` and use your machine LAN IP:

```bash
ip -4 addr show scope global
# then open http://<your-lan-ip>:8890/health
```

---

## HTTP API (current tonic serve path)

### Create render

```bash
curl -X POST http://127.0.0.1:8890/v1/renders \
  -H 'content-type: text/plain' \
  --data 'hello-from-http'
# {"id":"glance_...","expiresAt":"..."}
```

### Get render status

```bash
curl http://127.0.0.1:8890/v1/renders/glance_<id>
```

### View render

```bash
curl http://127.0.0.1:8890/p/glance_<id>
```

### Revoke render

```bash
curl -X DELETE http://127.0.0.1:8890/v1/renders/glance_<id>
```

---

## Storage and logs

Default storage root:
- `~/.glance` (or `$XDG_DATA_HOME/glance` if set)

Per share:
- `metadata.json`
- `raw.txt`
- rendered artifact (`content.txt`, `content.md`, or `content.html`)

Audit log:
- `~/.glance/audit.log`

---

## Security behavior implemented

- TTL policy and allowlist enforcement
- Payload size limit: 2 MB
- Markdown/HTML safety checks + normalization
- Burn-after-read lifecycle
- Audit event logging (no raw content leakage)
- Token/HMAC helpers implemented via Rust-backed system wrappers

---

## Test

```bash
TONIC=/home/mobrienv/projects/tonic/target/debug/tonic
$TONIC test .
python3 tests/serve_lifecycle_probe.py "$TONIC" "$PWD"
```

As of current main branch, the suite includes CLI/security/serve E2E coverage and is passing locally.

---

## Project layout

- `src/main.tn` — app entry
- `src/glance.tn` — command dispatch and share workflow
- `src/serve.tn` — HTTP server + routes
- `src/render.tn` — render modes and sanitization checks
- `src/storage.tn` — storage lifecycle
- `src/security_policy.tn` — TTL/payload constraints
- `src/audit_log.tn` — audit logging
- `src/auth.tn`, `src/token.tn` — auth/signature utilities
- `tests/` — Tonic tests + Python serve lifecycle probe

---
