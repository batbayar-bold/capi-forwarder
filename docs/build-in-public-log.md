# Build-in-Public Log

Running log of published posts for the Shopify → Pinterest Conversions API spike.
Published content is in English. Newest entries added at the bottom as the week progresses.

---

## Day 2 — First conversion event fires (2026-07-08)

**Screenshot:** storefront + DevTools Console showing `[capi-web-pixel] page_viewed`
(optionally paired with Settings → Customer events showing the app pixel **Connected**).

### Short (X / threads)

> Day 2 of building in public 🛠️
>
> I'm building a server-side conversion-tracking tool for Shopify stores.
>
> Today: scaffolded the app, wrote a Shopify **web pixel** that runs in a locked-down sandbox, and got it to fire on a live storefront.
>
> First event captured 👇 The foundation is live.
>
> [screenshot]

### Long (LinkedIn / blog)

> **Building in public — Day 2: the first conversion event fires** 🛠️
>
> I'm building a server-side conversion-tracking tool for Shopify. The goal: when someone buys, reliably forward that purchase to the ad platform's Conversions API — hashed and deduplicated — so stores stop losing conversion signal to ad blockers, ITP, and iOS.
>
> **Day 1** was concept + setup: why server-side tracking beats a browser-only pixel, and spinning up a dev store to build against.
>
> **Day 2**, today:
> • Scaffolded a Shopify app (React Router template)
> • Built a **web pixel extension** — code that runs in Shopify's *strict sandbox*: no DOM, no cookies, no direct backend access. It can only listen to store events and forward them out.
> • Activated it and watched it fire `page_viewed` on a real storefront 👇
>
> Small step, but it's the hard part of the plumbing: getting *your* code running safely inside someone else's checkout.
>
> Next: capturing the event that actually matters — `checkout_completed` — and pulling out the order, email, and value. Because here's the thing most stores miss: **the data you need is already in the checkout event. They just never forward it server-side.**
>
> Following along as I build this out this week.
>
> [screenshot]

**Hashtags / framing:** `#buildinpublic`, tag as Day 2/7 to signal the series.

---

## Day 3 — The purchase payload

> The data you need is already in the checkout event — most stores just never
> forward it server-side.
>
> Subscribed to `checkout_completed` and pulled out order id, total, currency,
> and line items on a real test order. The whole conversion is right there in
> the browser; the gap is that almost nobody relays it to the ad platform from
> their own server. [screenshot of extracted fields]

## Day 4 — Hash PII on the server, never in the client

> Rule I learned the hard way reading the CAPI docs: customer email/phone must
> be SHA-256 hashed **before** they leave your server — and never touched in the
> browser bundle, where anyone can read them.
>
> Built a tiny platform-agnostic utility: normalize (trim/lowercase) → hash →
> assemble `user_data`. Same code will feed Meta, TikTok, Snap — they all share
> this shape. 16 unit tests, including one that asserts the raw email never
> appears in the output. [test suite green]

## Day 5 — First server → Pinterest event

> First event sent from my own server straight into the Pinterest Conversions
> API and showing up in Events Manager. No browser pixel involved in the send —
> hashed identity, order value, dedup id, all assembled server-side. [Events
> Manager screenshot]

## Day 6 — End to end

> A real store order now flows automatically: checkout → my app's server →
> Pinterest, hashed and deduplicated on the order id, with zero PII in the
> browser bundle.
>
> The satisfying debugging moment: the event kept getting rejected until I
> realized Pinterest needs *identity* — either a hashed email OR the client IP +
> user-agent. The pixel can't see the real IP (it's sandboxed), so the server
> stamps it from the request headers. That's the whole reason this has to be
> server-side. [flow GIF]

---

## Day 7 — Teardown: I built server-side conversion tracking for Shopify in a week

*Long-form (LinkedIn / blog). The week's headline post.*

> **I spent a week building the thing most Shopify stores are quietly losing money on: server-side conversion tracking. Here's the whole teardown.**
>
> **The problem.** When someone buys, the store is supposed to tell the ad platform "this person converted" so the platform can optimize and attribute. Most stores do this with a *browser pixel* — JavaScript that fires from the shopper's browser. But browsers now block a huge share of that: ad blockers, Safari's ITP, iOS, tab-closes. You lose 10–30%+ of your conversions signal, and worse signal means worse ad performance and blind reporting.
>
> **The fix** is a Conversions API (CAPI): your *server* tells the ad platform directly, so blockers can't intercept it. Every major platform has one — Meta, Pinterest, TikTok, Snap. I built the pipe for Shopify → Pinterest, but the mechanics are identical across all of them.
>
> **What I built, in one line:** a Shopify app whose web pixel forwards `checkout_completed` to my own server, which hashes the customer data and relays it to the Pinterest Conversions API — deduplicated, consent-gated, with zero PII in the browser.
>
> **Five things I learned that most write-ups skip:**
>
> 1. **The data is already in the checkout event.** Order value, items, the customer — it's all right there client-side. The gap isn't data, it's that stores never relay it server-side.
> 2. **You hash PII on the server, never in the browser.** Email/phone get SHA-256'd *before* they leave my server. Anything in the browser bundle is readable by anyone.
> 3. **Shopify now redacts PII from pixels by default.** Since Dec 2025, email/phone come back `null` unless your app is explicitly approved for it. Privacy by default — you request the minimum you need. (This is the difference between a "good" and "poor" match score.)
> 4. **The platform needs *identity*, and the server is the only one who can supply the fallback.** Pinterest requires a hashed email OR (client IP + user-agent). The sandboxed pixel can't read the real IP — the server stamps it from the request. That single fact is *why* this has to be server-side.
> 5. **One event, deduplicated.** The browser and server can both report the same order; a shared `event_id` (I used the order id) makes the platform count it once.
>
> **"But Pinterest already has a Conversions API — why build anything?"** Because the CAPI is a *destination*, not a pipeline. Something has to capture, normalize, hash, dedupe, and reliably deliver the event. That "something" is the actual work — and building it is how you learn where real stores lose signal.
>
> **The honest scorecard.** Match quality today rests on IP + user-agent (email is still pending Shopify's protected-data approval — the single biggest lever to lift it). Events are consent-gated and retry on transient failures. Next steps if I push past the spike: source events from Shopify order webhooks (no browser at all) and fan out to multiple platforms from one clean event.
>
> Code, commit-by-commit, is public. Ask me anything about server-side tracking — I now have opinions.

*Short (X):*

> Spent a week building server-side conversion tracking for Shopify → Pinterest.
>
> Why it matters: browser pixels lose 10–30% of conversions to blockers/ITP. The server-side API doesn't.
>
> 5 things I learned (hashing, PII redaction, identity, dedup, consent) 🧵

**Metric to drop in before posting:** the Pinterest Event Quality / match score once the protected-data email approval lands (turns "matched on IP+UA" into a concrete number).
