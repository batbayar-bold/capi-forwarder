/**
 * Day 5 mini-build: manually POST one hardcoded test event to Pinterest CAPI
 * and confirm it lands in Ads Manager → Conversions → Test events.
 *
 * Pinterest has no `test_event_code` body field (unlike Meta) — a request is
 * marked as a test by appending `?test=true` to the endpoint URL. Test events
 * show up in the Test events panel and are NOT counted as real conversions.
 *
 * Usage: npm run send-test-event
 * Requires PINTEREST_AD_ACCOUNT_ID, PINTEREST_ACCESS_TOKEN in .env (see .env.example).
 */
import {buildPinterestEvent, buildUserData} from "../app/lib/capi";

const adAccountId = process.env.PINTEREST_AD_ACCOUNT_ID;
const accessToken = process.env.PINTEREST_ACCESS_TOKEN;

if (!adAccountId || !accessToken) {
  throw new Error("Missing PINTEREST_AD_ACCOUNT_ID or PINTEREST_ACCESS_TOKEN in .env");
}

const userData = buildUserData({
  email: "test@mail.com",
  clientIpAddress: "203.0.113.7",
  clientUserAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
});

const body = buildPinterestEvent({
  eventName: "checkout",
  eventTime: Math.floor(Date.now() / 1000),
  eventId: `manual-test-${Date.now()}`,
  userData,
  customData: {
    currency: "USD",
    value: "42.00",
    order_id: "manual-test-order",
  },
});

const response = await fetch(
  `https://api.pinterest.com/v5/ad_accounts/${adAccountId}/events?test=true`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  },
);

const result = await response.json();
console.log(`Status: ${response.status}`);
console.log(JSON.stringify(result, null, 2));

if (!response.ok) {
  process.exitCode = 1;
}
