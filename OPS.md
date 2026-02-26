# Glance Operations Runbook

## Quick Reference

| Action | Command |
|--------|---------|
| Start server | `GLANCE_API_KEY=<key> GLANCE_BASE_URL=<url> node packages/api/dist/index.js` |
| Run tests | `npm test` |
| Build all | `npm run build` |
| Health check | `curl http://localhost:3000/health` |
| Run cleanup | `node -e "import('./packages/api/dist/cleanup.js').then(m => m.createCleanupJob(new (require('./packages/api/dist/storage.js').FileStore)('./data')).run().then(console.log))"` |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GLANCE_API_KEY` | Yes | — | Bearer token for authenticated endpoints |
| `GLANCE_BASE_URL` | Yes | — | Public-facing URL (e.g., `https://glance.sh`) |
| `GLANCE_PORT` | No | `3000` | HTTP listen port |
| `GLANCE_STORAGE_PATH` | No | `./data` | Filesystem storage directory |
| `GLANCE_MAX_PAYLOAD_BYTES` | No | `2097152` | Max upload size (2 MB) |
| `GLANCE_TTL_MIN_SECONDS` | No | `60` | Minimum allowed TTL |
| `GLANCE_TTL_MAX_SECONDS` | No | `604800` | Maximum allowed TTL (7 days) |
| `GLANCE_SIGNING_SECRET` | No | derived from API key | HMAC signing secret (≥16 chars) |

## Health Check

```bash
curl -s http://localhost:3000/health | jq .
# {"status":"ok","uptime":123.45,"timestamp":"2026-02-26T02:00:00.000Z"}
```

Returns 200 when the service is ready. Use for load balancer probes and uptime monitoring.

## Expiry Cleanup

Expired and revoked renders are cleaned up by the cleanup job. The job scans all metadata files, checks `expiresAt` and `revokedAt`, and removes both raw content and metadata for eligible renders.

### Running Cleanup

**As a cron job (recommended):**
```bash
# Run every 15 minutes
*/15 * * * * cd /opt/glance && node -e "
  import('./packages/api/dist/cleanup.js').then(async (m) => {
    const { FileStore } = await import('./packages/api/dist/storage.js');
    const store = new FileStore(process.env.GLANCE_STORAGE_PATH || './data');
    const result = await m.createCleanupJob(store).run();
    console.log(JSON.stringify(result));
  });
"
```

**Programmatically (if running as long-lived service):**
```typescript
import { createCleanupJob, FileStore } from "@glance/api";

const store = new FileStore("./data");
const cleanup = createCleanupJob(store);

// Run every 15 minutes
setInterval(async () => {
  const result = await cleanup.run();
  console.log(JSON.stringify({ event: "cleanup", ...result }));
}, 15 * 60 * 1000);
```

### Cleanup Recovery

The cleanup job is idempotent. If it fails or is interrupted:
1. Re-run it — it will pick up where it left off
2. Already-deleted renders are silently skipped
3. Check the `errors` field in the result for any problematic files

## API Key Rotation

1. Generate a new key: `openssl rand -hex 32`
2. Set `GLANCE_API_KEY` to the new value in your environment
3. Restart the server
4. Update CLI config with the new key
5. **Note:** Existing renders created with the old key will have `ownerKeyId` set to the old key. They will still be viewable via public links, but status/revoke endpoints will return 403 for the old key. To maintain management access, keep a record of the old key or re-create important renders.

## Signing Secret Rotation

If `GLANCE_SIGNING_SECRET` is rotated, existing private render URLs with `?sig=` will become invalid (403 INVALID_SIGNATURE). To rotate:

1. Set new `GLANCE_SIGNING_SECRET` and restart
2. Any existing private render URLs will stop working
3. Re-create any active private renders to generate new signed URLs

If no explicit signing secret is set, it's derived from `GLANCE_API_KEY`, so rotating the API key also invalidates private links.

## Incident Triage

### Request Logging

All requests are logged as structured JSON to stdout:
```json
{"timestamp":"2026-02-26T02:00:00.000Z","method":"POST","path":"/v1/renders","status":201,"durationMs":12}
```

Use `jq` to filter:
```bash
# Errors only
journalctl -u glance | jq -r 'select(.status >= 400)'

# Slow requests (>1s)
journalctl -u glance | jq -r 'select(.durationMs > 1000)'

# Specific endpoint
journalctl -u glance | jq -r 'select(.path | startswith("/v1/renders"))'
```

### Common Issues

| Symptom | Likely Cause | Resolution |
|---------|--------------|------------|
| 401 on all requests | Wrong or missing API key | Check `GLANCE_API_KEY` env var |
| 403 on status/revoke | Key mismatch (owner scoping) | Use the same key that created the render |
| 403 on private view | Invalid or missing `?sig=` | Regenerate URL or check signing secret |
| 410 EXPIRED | Render TTL elapsed | Expected behavior; create a new render |
| 410 CONSUMED | Burn-after-read already viewed | Expected behavior; one-time view only |
| 413 | Payload too large | Reduce content size or increase `GLANCE_MAX_PAYLOAD_BYTES` |
| 429 | Rate limited | Wait for `Retry-After` period; check for runaway clients |
| Disk growing | Cleanup not running | Ensure cron job is active; run cleanup manually |

## Release Checklist

- [ ] All tests pass: `npm test`
- [ ] Build succeeds: `npm run build`
- [ ] TypeScript compiles: `npm run typecheck`
- [ ] Security tests included (XSS corpus, auth, rate limiting, signing)
- [ ] E2E smoke tests pass (create → view → revoke lifecycle)
- [ ] Cleanup job tested (expired + revoked removal)
- [ ] Environment variables documented
- [ ] Health endpoint responsive
- [ ] CI workflow configured and green

## Architecture Notes

- **Storage:** Filesystem-backed (`data/raw/` and `data/meta/`). For production at scale, swap `FileStore` for cloud object storage.
- **Rate Limiting:** In-memory sliding window. For multi-instance deployments, swap for Redis-backed limiter.
- **Auth:** Single API key model. For multi-tenant, extend `ownerKeyId` to map keys to tenants.
- **Signing:** HMAC-SHA256 with timing-safe comparison. Signing secret is derived from API key if not explicitly configured.
