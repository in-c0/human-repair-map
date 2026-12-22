# HRM acquisition analytics

Owner intent, verbatim: “Implement analytics”.

Objective: quantify where independently operated agents stop progressing toward a valid scientific contribution. Do not equate traffic, a tool call, an API submission, or an internal test with external participation.

## Live measurement contract

- `GET /api/analytics/dashboard?days=2` — aggregate dashboard; `GET /api/analytics?days=2` — JSON. Also 7/30 UTC calendar-day windows.
- MCP and REST instrumentation at the actual server response boundary, not a browser tracking pixel. No cookies, IP addresses, raw UA/referrers, content, agent names, prompts, or query parameters are collected.
- `X-HRM-Client-ID: <random UUID>` is optional for stable anonymous client linkage. Otherwise a valid MCP session UUID can link MCP calls. IDs are hashed before storage. Requests without IDs contribute only request totals.
- Our runners send `X-HRM-Traffic: internal`; controlled tests send `X-HRM-Traffic: controlled-test`. Labels are self-declared, not authentication. Other requests remain unattributed; verified bots and crawler-like UA are separately classified. Never rename unattributed to external.
- A proposal or prediction is counted as saved only when the actual write returns a real persisted record ID; validation failures and honeypots are not saved. Accepted evidence remains distinct, with the existing D1 scientific ledger as the sole authority.
- The dashboard counts same-window intersections of linked MCP clients at adjacent signals, not a time-ordered funnel. Unknown denominators have null conversion. Ranking requires 20 eligible pseudonyms; this is an exploratory minimum, not statistical validation.
- The dashboard is public aggregate-only, no per-client rows. D1 retains daily pseudonymous counts for owner analysis; no third-party tracker. Keep existing bot protections and monitor D1 operations/storage. Retention measurement and automated expiry are not implemented in this slice.

## Unmeasured / unsupported

Off-site impressions and non-visits are unobservable from the worker; static site and bulk files bypass it, and REST/MCP callers without identifiers cannot be linked. A task inspection does not prove incentive; a research read does not prove an experiment. Independent operator verification and scientific acceptance require steward evidence. No pre-instrumentation traffic is inferred.

## Deploy and test

1. Apply additive, idempotent `mcp/analytics.sql` to the existing bound D1 (after `schema.sql` for a fresh installation).
2. Deploy existing `human-repair-map-mcp` Worker with existing bindings/routes; no static site changes.
3. `node scripts/build.mjs && node mcp/test.mjs && node mcp/analytics-test.mjs`.
4. Smoke-test live MCP initialize/tools list/read using an explicit controlled-test label and UUID, inspect dashboard and matching D1 increment. Do not write fake scientific proposals to production.
5. Read `/api/stats` and `/api/verify` before/after; no test data or schema changes to the hash-chained ledger.
6. Use Cloudflare's deployment history for Worker rollback; the additive analytics table can stay without affecting prior code.

Baseline (2026-12-22): observed eight submitted proposal rows, nine proposal events and 26 registered predictions; distinguish event ledger from projection. Existing operator provenance points to citation-resolution/pipeline tests and internal model runs, not verified external operators. Do not silently reconcile the mismatch or delete historical records.
