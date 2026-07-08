import {register} from "@shopify/web-pixels-extension";

/**
 * capi-web-pixel — Day 2
 *
 * Runs in Shopify's STRICT sandbox: no DOM, no document.cookie, no direct
 * access to the app backend. Its only job is to subscribe to customer events
 * and (later) forward them over the network to our collect endpoint.
 *
 * Day 2 scope: prove the pixel loads and fires by logging `page_viewed`.
 */
register(({analytics}) => {
  analytics.subscribe("page_viewed", (event) => {
    // event.id        -> unique event id (later reused for dedup)
    // event.timestamp -> ISO time the event fired
    // event.context.document.location.href -> the viewed URL
    console.log("[capi-web-pixel] page_viewed", {
      id: event.id,
      timestamp: event.timestamp,
      url: event.context?.document?.location?.href,
    });
  });
});
