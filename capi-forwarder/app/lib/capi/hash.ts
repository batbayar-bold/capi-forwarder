import {createHash} from "node:crypto";

/**
 * Platform-agnostic PII normalization + hashing for Conversions APIs.
 *
 * The same rules apply to Meta CAPI and Pinterest CAPI: identifiers are
 * normalized (trim / lowercase / strip formatting) and then SHA-256 hashed
 * (lowercase hex) before they ever leave the server. Raw PII must never be
 * sent to the ad platform, and must never appear in the client bundle — that's
 * why this module lives server-side and is imported only by the collect route.
 */

/** SHA-256 → lowercase hex. */
export function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Generic normalize-then-hash: trim surrounding whitespace and lowercase, then
 * SHA-256. This is the correct rule for email and most identity fields.
 *
 * Returns `undefined` for empty/nullish input so callers can omit the field
 * entirely rather than send an empty or bogus hash.
 */
export function normalizeAndHash(
  raw: string | null | undefined,
): string | undefined {
  const normalized = normalizeGeneric(raw);
  return normalized ? sha256(normalized) : undefined;
}

/** trim + lowercase. Shared base for email, name, state, zip, country. */
export function normalizeGeneric(
  raw: string | null | undefined,
): string | undefined {
  if (raw == null) return undefined;
  const normalized = raw.trim().toLowerCase();
  return normalized === "" ? undefined : normalized;
}

/**
 * Phone normalization per Meta/Pinterest guidance: strip everything that isn't
 * a digit (spaces, +, parens, dashes, letters) and drop leading zeros. The
 * number should include its country code. Returns digits only, unhashed.
 */
export function normalizePhone(
  raw: string | null | undefined,
): string | undefined {
  if (raw == null) return undefined;
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  return digits === "" ? undefined : digits;
}

/** Normalize a phone number, then SHA-256. */
export function hashPhone(raw: string | null | undefined): string | undefined {
  const normalized = normalizePhone(raw);
  return normalized ? sha256(normalized) : undefined;
}

/**
 * City normalization: lowercase and remove ALL whitespace and punctuation
 * (e.g. "San Francisco" -> "sanfrancisco"), then SHA-256.
 */
export function hashCity(raw: string | null | undefined): string | undefined {
  if (raw == null) return undefined;
  const normalized = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  return normalized === "" ? undefined : sha256(normalized);
}
