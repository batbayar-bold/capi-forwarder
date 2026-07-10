import {describe, expect, it} from "vitest";
import {
  hashCity,
  hashPhone,
  normalizeAndHash,
  normalizePhone,
  sha256,
} from "./hash";

// Known-good SHA-256 (lowercase hex) values, precomputed independently.
const HASH_TEST_MAIL = // sha256("test@mail.com")
  "f0e2a21bcf499cbc713c47d8f034d66e90a99f9ffcfe96466c9971dfdc5c9816";
const HASH_PHONE = // sha256("16505550100")
  "43b63f22d478442e6d58c9ba5eef8a8b378b9990aafb681d11e231e3ceab6294";

describe("normalizeAndHash (email / generic)", () => {
  it("normalizes 'Test@Mail.com ' to the known SHA-256 (the Day 4 done-when)", () => {
    expect(normalizeAndHash("Test@Mail.com ")).toBe(HASH_TEST_MAIL);
  });

  it("is deterministic — same input, same output", () => {
    expect(normalizeAndHash("Test@Mail.com ")).toBe(
      normalizeAndHash("Test@Mail.com "),
    );
  });

  it("is case- and whitespace-insensitive", () => {
    const variants = [
      "test@mail.com",
      "TEST@MAIL.COM",
      "  Test@Mail.com  ",
      "\tTEST@mail.COM\n",
    ];
    for (const v of variants) {
      expect(normalizeAndHash(v)).toBe(HASH_TEST_MAIL);
    }
  });

  it("returns undefined for empty / nullish input", () => {
    expect(normalizeAndHash(null)).toBeUndefined();
    expect(normalizeAndHash(undefined)).toBeUndefined();
    expect(normalizeAndHash("")).toBeUndefined();
    expect(normalizeAndHash("   ")).toBeUndefined();
  });

  it("never returns the raw value (it is actually hashed)", () => {
    const out = normalizeAndHash("test@mail.com");
    expect(out).not.toContain("test@mail.com");
    expect(out).toMatch(/^[0-9a-f]{64}$/); // 64 hex chars = SHA-256
  });
});

describe("normalizePhone / hashPhone", () => {
  it("strips formatting and country-code symbols to digits only", () => {
    expect(normalizePhone("+1 (650) 555-0100")).toBe("16505550100");
    expect(normalizePhone("1-650-555-0100")).toBe("16505550100");
  });

  it("drops leading zeros", () => {
    expect(normalizePhone("0044 20 7946 0000")).toBe("442079460000");
  });

  it("hashes the normalized phone to the known SHA-256", () => {
    expect(hashPhone("+1 (650) 555-0100")).toBe(HASH_PHONE);
  });

  it("returns undefined when there are no digits", () => {
    expect(normalizePhone("n/a")).toBeUndefined();
    expect(hashPhone(null)).toBeUndefined();
  });
});

describe("hashCity", () => {
  it("removes whitespace and punctuation before hashing", () => {
    // "San Francisco" and "sanfrancisco" must collapse to the same hash.
    expect(hashCity("San Francisco")).toBe(hashCity("sanfrancisco"));
    expect(hashCity("St. John's")).toBe(hashCity("stjohns"));
  });
});

describe("sha256", () => {
  it("produces lowercase hex of length 64", () => {
    expect(sha256("anything")).toMatch(/^[0-9a-f]{64}$/);
  });
});
