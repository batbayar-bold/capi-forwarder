import {register} from "@shopify/web-pixels-extension";

/**
 * capi-web-pixel — Days 2–6
 *
 * Runs in Shopify's STRICT sandbox: no DOM, no document.cookie, no direct
 * access to the app backend. Its only job is to subscribe to customer events
 * and forward them over the network to our collect endpoint.
 *
 *  Day 2: prove the pixel loads by logging `page_viewed`.
 *  Day 3: subscribe to `checkout_completed` (the purchase signal) and pull out
 *         the fields the Conversions API needs — order id, email, total,
 *         currency, line items.
 *  Day 6: fetch() the extracted payload to `settings.collectEndpointUrl`
 *         (the app's `/api/collect` route). The pixel never talks to
 *         Pinterest directly — hashing and the actual CAPI call happen
 *         server-side.
 */
register(({analytics, settings}) => {
  // --- Day 2: liveness check -------------------------------------------------
  analytics.subscribe("page_viewed", (event) => {
    console.log("[capi-web-pixel] page_viewed", {
      id: event.id,
      timestamp: event.timestamp,
      url: event.context?.document?.location?.href,
    });
  });

  // --- Day 3: the purchase payload ------------------------------------------
  // `checkout_completed` is the most reliable purchase signal — it fires after
  // the order is confirmed server-side, so the data here reflects a real order.
  analytics.subscribe("checkout_completed", (event) => {
    const checkout = event.data.checkout;

    // Log the FULL payload once so we can inspect the real shape in the console.
    console.log(
      "[capi-web-pixel] checkout_completed (full)",
      JSON.stringify(checkout, null, 2),
    );

    // Extract only what the Conversions API cares about. These map directly to
    // the Pinterest/Meta payload we build server-side later:
    //   order id  -> event_id (dedup key)
    //   email     -> user_data.em (hashed server-side, never here)
    //   total     -> custom_data.value
    //   currency  -> custom_data.currency
    //   lineItems -> custom_data.content_ids / contents
    const extracted = {
      order_id: checkout.order?.id ?? checkout.token, // dedup key
      email: checkout.email, // raw here; hashed on the server, never in this bundle
      total: checkout.totalPrice?.amount,
      currency: checkout.currencyCode ?? checkout.totalPrice?.currencyCode,
      lineItems: checkout.lineItems?.map((item) => ({
        product_id: item.variant?.product?.id,
        variant_id: item.variant?.id,
        title: item.title,
        quantity: item.quantity,
        price: item.variant?.price?.amount,
      })),
    };

    console.log("[capi-web-pixel] checkout_completed (extracted)", extracted);

    // --- Day 6: forward to our collect endpoint --------------------------
    // Fire-and-forget: the pixel doesn't need (or get) a meaningful response.
    fetch(settings.collectEndpointUrl, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(extracted),
    }).catch((error) => {
      console.error("[capi-web-pixel] failed to forward checkout_completed", error);
    });
  });
});
