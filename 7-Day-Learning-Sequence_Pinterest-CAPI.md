# 7-Day Learning Sequence — Shopify Web Pixels → Pinterest CAPI

*Companion doc to the Strategy Brief. Goal of the week: a working end-to-end spike on a dev store (Hoopblock clone) — intercept `checkout_completed` → server endpoint → Pinterest Conversions API → verified in Pinterest Events Manager. Plus first build-in-public post.*

**Daily budget:** ~2–3 h. Deliberately small because this is the depth engine **alongside** the permanent-role job search, not instead of it.

**Architecture mantra for the entire week:** Meta and Pinterest CAPI are structurally identical (pixel + server, shared `event_id`, SHA-256 PII, dedup). You learn the concept on Meta (best docs) and do a vocabulary swap for Pinterest.

---

## Before Day 1 — Prerequisites (30–45 min, one-time)

Nothing learned, just access created. Without these, nothing works from Day 2 onward.

- [ ] **Shopify Partner Account** — required for free dev stores.
- [ ] **Pinterest Business Account** + note your **Ad Account ID**.
- [ ] **Pinterest Conversion Access Token** — generate via Ads Manager → Conversions → Conversions API → Set up API → Conversion access token → Generate. Does not expire, no app ID needed.
- [ ] Local setup check: Node current, Shopify CLI installable.

**Done when:** You have a Partner login, a Pinterest token in your password manager, and Node + CLI running.

---

## Day 1 — Concept Spine & Dev Store

**Read (~45 min):** Meta CAPI Get Started
`developers.facebook.com/docs/marketing-api/conversions-api/`
Focus: Why server-side, the dual pixel-+-server model, the three integration paths (manual/gateway/partner). Your path is **manual/direct** — lock that in.

**Mini-build:** Create a dev store (Partner Dashboard), loosely mirror Hoopblock's category, add 1–2 test products. This is your sandbox lab for the week.

**Done when:** You can log into a fresh dev store and have a product in it that you can "purchase" later.

**Build-in-public note:** Start day 0 of a build log (EN). One line: *"Building a server-side conversion-tracking tool for Shopify. Day 1: setup."*

---

## Day 2 — App Scaffold & Web Pixel

**Read (~40 min):** Shopify Web Pixels — overview + sandbox
`shopify.dev/docs/api/web-pixels-api`
`shopify.dev/docs/apps/build/marketing-analytics/pixels`
Focus: Strict sandbox, what the sandbox **cannot** do (direct DOM/cookie access), `analytics.subscribe`.

**Mini-build:** Scaffold an app via CLI from the React Router/Remix template, get it running embedded in the dev store admin. Register a **web pixel app extension** that only logs `page_viewed` to the console.

**Done when:** You load a storefront page and see your `page_viewed` log fire.

**Build-in-public note:** Screenshot of the first firing event.

---

## Day 3 — Customer Events & the Purchase Payload

**Read (~30 min):** Standard Events
`shopify.dev/docs/api/web-pixels-api/standard-events`
Focus: `checkout_completed` (most reliable purchase signal — fires after server-side order confirmation) and `product_added_to_cart`.

**Mini-build:** Subscribe to `checkout_completed`, **log the full payload**, extract `order_id`, `email`, `total`, `currency`, line items. Run a test order through the dev store.

**Done when:** After a test order, you see your extracted fields cleanly in the log.

**Build-in-public note:** *"The data you need is already in the checkout event — most stores just never forward it server-side."*

---

## Day 4 — The Transferable CAPI Mechanics (learned on Meta)

**Read (~60 min), in this order:**
1. `.../conversions-api/using-the-api` — POST structure, batching, dropped events
2. `.../conversions-api/parameters` — required fields: `event_name`, `event_time`, `user_data`; `action_source = website`
3. `.../parameters/customer-information-parameters` — **hashing + match priority (High/Medium/Low)**
4. `.../parameters/custom-data` — `value`, `currency`, `content_ids`, `order_id`
5. Dedup guide (linked from Parameters): matching `event_id` + `event_name`, 48 h window

**Mini-build (platform-agnostic, directly reusable for Pinterest):** Write a utility — `normalizeAndHash()` (lowercase/trim → SHA-256) for email/phone + a `buildUserData()`. Secure with a unit test against a known hash. **No Meta ad account needed** — you're building only the reusable foundation here.

**Done when:** `normalizeAndHash("Test@Mail.com ")` deterministically returns the same SHA-256 value, test green.

**Build-in-public note:** *"Why you hash PII on the server, never in the client bundle."*

---

## Day 5 — Pinterest Transfer

**Read (~40 min):**
1. `help.pinterest.com/en/business/article/the-pinterest-api-for-conversions` — overview, token, direct integration
2. `developers.pinterest.com/docs/conversions/updated/` — setup
3. `developers.pinterest.com/docs/api/v5/events-create/` — **the payload schema** (POST `/v5/ad_accounts/{ad_account_id}/events`)

**Deltas from Meta (the entire swap):**
- Endpoint: `/v5/ad_accounts/{ad_account_id}/events` · Auth: conversion token
- `action_source`: `web` / `app_android` / `app_ios` / `offline`
- Click ID: `epik` (`click_id`) instead of fbc/fbp — strongest match signal
- Minimum identity: **one of** `em`, `hashed_maids`, **or** `client_ip_address` + `client_user_agent`
- Standard e-commerce events: only `add_to_cart` and `checkout`
- Dedup window: 24 h (vs. 48 h)

**Mini-build:** Write a Pinterest payload builder (reuse your Day 4 hash utility), POST a **test event with `test_event_code`** and hardcoded data to `/events`. Verify in Pinterest Events Manager → Test Events that it arrives.

**Done when:** Your manually triggered test event appears in Pinterest Events Manager.

**Build-in-public note:** Screenshot of the first real server → Pinterest event. **This is your strongest post of the week.**

---

## Day 6 — Wire End-to-End

**Read:** nothing new — today is pure building.

**Mini-build:** Close the chain:
`checkout_completed` (web pixel) → your app backend endpoint → Pinterest payload builder → POST `/events`.
- Set `event_id = order_id`
- Send the **same** `event_id` from the browser pixel → dedup
- Hash PII server-side, include `client_ip_address` + `client_user_agent`
- Trigger a test order in the dev store and watch it flow through

**Done when:** A real dev store order automatically produces exactly **one** Pinterest conversion event (deduplicated).

**Build-in-public note:** Short Loom/GIF of the complete flow.

---

## Day 7 — Harden & Publish

**Read (~30 min, skim):** Pinterest "Event Quality Score" / Meta "Event Match Quality" + consent considerations.

**Mini-build (hardening):**
- Retry with backoff + simple error logging for failed POSTs
- Respect consent / `opt_out`
- Check match quality: which fields do you need to achieve EQS "Good"?

**Publish:** Write your first **build-in-public teardown** (EN) — what you built, a real quality metric (e.g. event match / EQS score), and the "why most stores lose this" hook. Post on batbayarbold.com + LinkedIn.

**Done when:** v0 runs robustly **and** the first post is live.

---

## Guardrails (from the Strategy Brief)

- **Don't add a platform mid-week.** No "let me just throw in Meta + TikTok too." Narrow Pinterest spike first, then widen. That's the breadth trap.
- **The build is the content.** Every day produces something postable. Don't wait until "finished."
- **Red thread = the number.** If a step doesn't improve tracking accuracy or conversion visibility, it doesn't belong in this week.
- **Language:** Learning doc and code comments — whatever works. But **published** content in English.

---

## Weekly Goal (one line)

> By the end: a Shopify app that automatically sends `checkout_completed` — deduplicated and PII-hashed — to the Pinterest Conversions API, proven against your own store, publicly documented.
