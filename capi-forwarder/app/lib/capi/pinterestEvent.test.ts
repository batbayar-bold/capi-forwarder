import {describe, expect, it} from "vitest";
import {buildPinterestEvent} from "./pinterestEvent";
import {buildUserData} from "./userData";

describe("buildPinterestEvent", () => {
  const userData = buildUserData({
    email: "buyer@example.com",
    clientIpAddress: "203.0.113.7",
    clientUserAgent: "UA",
  });

  it("builds the v5 events request shape with defaults", () => {
    const body = buildPinterestEvent({
      eventName: "checkout",
      eventTime: 1_700_000_000,
      eventId: "6668144410666",
      userData,
      customData: {currency: "USD", value: "42.00", order_id: "6668144410666"},
    });

    expect(body).toEqual({
      data: [
        {
          event_name: "checkout",
          action_source: "web",
          event_time: 1_700_000_000,
          event_id: "6668144410666",
          user_data: {
            em: [userData.em],
            client_ip_address: userData.client_ip_address,
            client_user_agent: userData.client_user_agent,
          },
          custom_data: {
            currency: "USD",
            value: "42.00",
            order_id: "6668144410666",
          },
        },
      ],
    });
  });

  it("wraps every hashed identifier in an array, per Pinterest's schema", () => {
    const fullUserData = buildUserData({
      email: "buyer@example.com",
      phone: "+1 650 555 0100",
      firstName: "Sally",
      lastName: "Tester",
      city: "San Francisco",
      state: "CA",
      zip: "94103",
      country: "US",
    });

    const body = buildPinterestEvent({
      eventName: "checkout",
      eventTime: 1_700_000_000,
      eventId: "order-1",
      userData: fullUserData,
      customData: {currency: "USD", value: "1.00"},
    });

    const pinterestUserData = body.data[0].user_data;
    for (const key of ["em", "ph", "fn", "ln", "ct", "st", "zp", "country"] as const) {
      expect(pinterestUserData[key]).toEqual([fullUserData[key]]);
    }
  });

  it("respects an explicit action_source override", () => {
    const body = buildPinterestEvent({
      eventName: "checkout",
      eventTime: 1_700_000_000,
      eventId: "order-1",
      userData,
      customData: {currency: "USD", value: "1.00"},
      actionSource: "app_ios",
    });

    expect(body.data[0].action_source).toBe("app_ios");
  });

  it("never leaks raw PII into the serialized payload", () => {
    const body = buildPinterestEvent({
      eventName: "checkout",
      eventTime: 1_700_000_000,
      eventId: "order-1",
      userData: buildUserData({email: "buyer@example.com", firstName: "Sally"}),
      customData: {currency: "USD", value: "1.00"},
    });

    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain("buyer@example.com");
    expect(serialized).not.toContain("Sally");
  });
});
