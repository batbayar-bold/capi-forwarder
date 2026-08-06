import {afterEach, describe, expect, it, vi} from "vitest";
import {sendPinterestEvent} from "./pinterestClient";
import type {PinterestEventsRequestBody} from "./pinterestEvent";

const body: PinterestEventsRequestBody = {
  data: [
    {
      event_name: "checkout",
      action_source: "web",
      event_time: 1_700_000_000,
      event_id: "order-1",
      user_data: {client_ip_address: "203.0.113.7"},
      custom_data: {currency: "USD", value: "1.00"},
    },
  ],
};

describe("sendPinterestEvent", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts to the ad account's events endpoint with a bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({num_events_processed: 1}), {status: 200}),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendPinterestEvent({
      adAccountId: "123",
      accessToken: "secret-token",
      body,
    });

    expect(result).toEqual({
      ok: true,
      status: 200,
      result: {num_events_processed: 1},
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.pinterest.com/v5/ad_accounts/123/events",
    );
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer secret-token");
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("appends ?test=true when test is requested", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({num_events_processed: 1}), {status: 200}),
    );
    vi.stubGlobal("fetch", fetchMock);

    await sendPinterestEvent({
      adAccountId: "123",
      accessToken: "secret-token",
      body,
      test: true,
    });

    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.pinterest.com/v5/ad_accounts/123/events?test=true",
    );
  });

  it("surfaces non-2xx responses via ok/status without throwing", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({code: 1, message: "bad request"}), {
        status: 400,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendPinterestEvent({
      adAccountId: "123",
      accessToken: "secret-token",
      body,
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.result).toEqual({code: 1, message: "bad request"});
  });
});
