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

<!-- Day 3+ posts go here as the week progresses -->
