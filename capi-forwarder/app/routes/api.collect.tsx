import type {ActionFunctionArgs} from "react-router";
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

export async function action({request}: ActionFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, {status: 204, headers: CORS_HEADERS});
  }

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
  const clientIpAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientUserAgent = request.headers.get("user-agent") ?? undefined;

  const userData = buildUserData({
    email: payload.email,
    clientIpAddress,
    clientUserAgent,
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
