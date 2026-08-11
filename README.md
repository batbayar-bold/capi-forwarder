# conversions-api

Server-side conversion tracking for Shopify → **Pinterest Conversions API**.

A Shopify app that intercepts the storefront `checkout_completed` event, forwards it to
a server endpoint, and relays it to the Pinterest Conversions API — **deduplicated**
(`event_id = order_id`) and with **PII hashed server-side** (SHA-256). The CAPI mechanics
are learned on Meta's docs and vocabulary-swapped to Pinterest (the two are structurally
identical: pixel + server, shared `event_id`, hashed PII, dedup window).

> 7-day learning spike + build-in-public. See
> [7-Day-Learning-Sequence_Pinterest-CAPI.md](./7-Day-Learning-Sequence_Pinterest-CAPI.md).

## Architecture (spike decisions)

```
Storefront (web pixel, sandboxed)
      │  checkout_completed  → fetch/sendBeacon (event JSON)
      ▼
Public app route  /api/collect   ← stamps client IP + User-Agent server-side
      │  buildUserData() + normalizeAndHash()  (SHA-256 PII)
      ▼
Pinterest Conversions API   POST /v5/ad_accounts/{id}/events
```

- **Server-only** relay for the spike — `event_id = order_id`; dedup is designed and
  documented, not exercised with a second client-side tag.
- **IP + User-Agent are captured server-side** from the request, never sent by the
  sandboxed pixel (the sandbox can't read the real client IP).
- PII is **only ever hashed on the server** — raw email/phone never ship in the client bundle.

## Status

- [x] Day 1 — concept + dev store
- [x] Day 2 — app scaffold + web pixel (`page_viewed` log)
- [x] Day 3 — `checkout_completed` payload extraction (⚠️ email null until protected-data access approved)
- [x] Day 4 — `normalizeAndHash()` / `buildUserData()` + unit test (16 tests green)
- [x] Day 5 — Pinterest payload builder + test event (real test event verified in Events Manager)
- [x] Day 6 — wire end-to-end (real order → pixel → `/api/collect` → Pinterest; forward succeeded, matched on IP+UA)
- [~] Day 7 — harden + publish (consent gate + retry/backoff done, 27 tests green, teardown drafted; email match-quality + posting pending)
