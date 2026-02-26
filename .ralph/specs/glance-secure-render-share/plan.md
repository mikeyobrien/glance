# Glance E2E Validation Plan

## Scenario 1 — CLI upload from file
- Create local HTML file.
- Run `glance <file> --ttl 24h`.
- Verify share URL returns rendered content.

## Scenario 2 — CLI upload from stdin
- Pipe markdown into CLI using `--stdin`.
- Verify rendered output and content type handling.

## Scenario 3 — URL ingestion (client-side fetch)
- Run `glance --from-url <https-url>`.
- Verify backend stores uploaded bytes; no server-side arbitrary fetch.

## Scenario 4 — Private link and signature validation
- Create private render.
- Verify missing/invalid signature is denied.
- Verify valid signature permits access.

## Scenario 5 — Burn-after-read
- Create render with burn-after-read.
- First view succeeds; second view fails.

## Scenario 6 — Expiry and revoke
- Verify revoke path disables access.
- Verify expiry cleanup removes or tombstones expired renders.
