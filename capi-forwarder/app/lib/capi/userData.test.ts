import {describe, expect, it} from "vitest";
import {buildUserData} from "./userData";
import {normalizeAndHash} from "./hash";

describe("buildUserData", () => {
  it("hashes PII and passes IP + user agent through as plaintext", () => {
    const userData = buildUserData({
      email: "Test@Mail.com ",
      clientIpAddress: "203.0.113.7",
      clientUserAgent: "Mozilla/5.0 (Macintosh)",
    });

    expect(userData.em).toBe(normalizeAndHash("test@mail.com"));
    // IP and UA are NOT hashed — sent as-is.
    expect(userData.client_ip_address).toBe("203.0.113.7");
    expect(userData.client_user_agent).toBe("Mozilla/5.0 (Macintosh)");
  });

  it("never leaks raw PII into the output", () => {
    const raw = {email: "buyer@example.com", firstName: "Sally"};
    const serialized = JSON.stringify(buildUserData(raw));
    expect(serialized).not.toContain("buyer@example.com");
    expect(serialized).not.toContain("Sally");
  });

  it("omits fields that are empty or nullish", () => {
    const userData = buildUserData({
      email: "buyer@example.com",
      phone: "",
      firstName: null,
      city: undefined,
    });

    expect(userData.em).toBeDefined();
    expect(userData).not.toHaveProperty("ph");
    expect(userData).not.toHaveProperty("fn");
    expect(userData).not.toHaveProperty("ct");
  });

  it("produces only the shared Meta/Pinterest keys", () => {
    const userData = buildUserData({
      email: "buyer@example.com",
      phone: "+1 650 555 0100",
      firstName: "Sally",
      lastName: "Tester",
      city: "San Francisco",
      state: "CA",
      zip: "94103",
      country: "US",
      clientIpAddress: "203.0.113.7",
      clientUserAgent: "UA",
    });

    expect(Object.keys(userData).sort()).toEqual(
      [
        "client_ip_address",
        "client_user_agent",
        "country",
        "ct",
        "em",
        "fn",
        "ln",
        "ph",
        "st",
        "zp",
      ].sort(),
    );
    // Every hashed field is a 64-char hex digest.
    for (const key of ["em", "ph", "fn", "ln", "ct", "st", "zp", "country"] as const) {
      expect(userData[key]).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("returns an empty object when given nothing usable", () => {
    expect(buildUserData({})).toEqual({});
  });
});
