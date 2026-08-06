import type {ActionFunctionArgs, LoaderFunctionArgs} from "react-router";
import {buildPinterestEvent, buildUserData, sendPinterestEvent} from "../lib/capi";

/**
 * Public collect endpoint — Day 6.
 *
 * Intentionally a plain app route, NOT gated behind Shopify admin
 * `authenticate.admin()` and NOT an App Proxy (locked architecture decision):
 * the storefront web pixel (strict sandbox, no session) POSTs here directly.
 * CORS is wide open because the storefront origin isn't known ahead of time.
 */
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

interface CollectRequestBody {
  order_id?: string;
  email?: string | null;
  total?: number | string;
  currency?: string;
  lineItems?: Array<{product_id?: string | number | null}>;
}

/**
 * Non-mutation methods (GET/HEAD/OPTIONS) route to the loader in React Router.
 * The browser's CORS preflight is an OPTIONS request, so it must be answered
 * here — the `action` only runs for POST.
 */
export async function loader({request}: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, {status: 204, headers: CORS_HEADERS});
  }
  return new Response("Method Not Allowed", {status: 405, headers: CORS_HEADERS});
}

export async function action({request}: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {status: 405, headers: CORS_HEADERS});
  }

  const adAccountId = process.env.PINTEREST_AD_ACCOUNT_ID;
  const accessToken = process.env.PINTEREST_ACCESS_TOKEN;
  // When set, send with `?test=true` so events land in Pinterest's Test Events
  // panel instead of counting as real conversions — used for verification.
  const testMode = /^(1|true|yes)$/i.test(process.env.PINTEREST_TEST_MODE ?? "");
  if (!adAccountId || !accessToken) {
    console.error(
      "[api.collect] Missing PINTEREST_AD_ACCOUNT_ID/PINTEREST_ACCESS_TOKEN",
    );
    return Response.json(
      {error: "server not configured"},
      {status: 500, headers: CORS_HEADERS},
    );
  }

  let payload: CollectRequestBody;
  try {
    payload = await request.json();
  } catch {
    return Response.json({error: "invalid JSON"}, {status: 400, headers: CORS_HEADERS});
  }

  const orderId = payload.order_id;
  if (!orderId) {
    return Response.json(
      {error: "order_id is required"},
      {status: 400, headers: CORS_HEADERS},
    );
  }

  // Server-side per the locked decision — the sandboxed pixel cannot see these.
  // Behind a CDN/tunnel the real client IP can arrive in any of these headers;
  // check the common ones in priority order.
  const clientIpAddress =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("true-client-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined;
  const clientUserAgent = request.headers.get("user-agent") ?? undefined;

  const userData = buildUserData({
    email: payload.email,
    clientIpAddress,
    clientUserAgent,
  });

  // Diagnostic: which identity signals did we actually capture? Pinterest needs
  // at least `em` OR (`client_ip_address` + `client_user_agent`).
  console.log("[api.collect] identity", {
    eventId: orderId,
    hasEmail: Boolean(userData.em),
    hasIp: Boolean(userData.client_ip_address),
    hasUa: Boolean(userData.client_user_agent),
  });

  const contentIds = payload.lineItems
    ?.map((item) => (item.product_id != null ? String(item.product_id) : undefined))
    .filter((id): id is string => id !== undefined);

  const body = buildPinterestEvent({
    eventName: "checkout",
    eventTime: Math.floor(Date.now() / 1000),
    eventId: orderId, // dedup key — same order_id the browser pixel would send
    userData,
    customData: {
      currency: payload.currency ?? "USD",
      value: String(payload.total ?? "0"),
      order_id: orderId,
      content_ids: contentIds,
      num_items: payload.lineItems?.length,
    },
  });

  const {ok, status, result} = await sendPinterestEvent({
    adAccountId,
    accessToken,
    body,
    test: testMode,
  });

  if (!ok) {
    console.error("[api.collect] Pinterest rejected event", result);
  } else if (testMode) {
    console.log("[api.collect] sent TEST event", {eventId: orderId});
  }

  return Response.json(result, {status: ok ? 200 : status, headers: CORS_HEADERS});
}
