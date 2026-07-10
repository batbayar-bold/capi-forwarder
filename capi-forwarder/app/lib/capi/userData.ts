import {hashCity, hashPhone, normalizeAndHash} from "./hash";

/**
 * Raw (unhashed) customer identifiers as captured from the checkout event and
 * the incoming request. Everything here is plaintext PII — it must be turned
 * into {@link UserData} via {@link buildUserData} before being sent anywhere.
 */
export interface RawUserData {
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  city?: string | null;
  /** 2-letter region/state code, e.g. "MT". */
  state?: string | null;
  zip?: string | null;
  /** 2-letter ISO country code, e.g. "US". */
  country?: string | null;
  /**
   * Captured SERVER-SIDE from the request. NOT hashed — the platforms expect
   * these in plaintext and use them as a fallback match signal.
   */
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
}

/**
 * Normalized + hashed identifiers, keyed the way both Meta and Pinterest expect
 * (`em`, `ph`, `fn`, ...). These keys are the shared subset of the two APIs, so
 * this object drops straight into either platform's `user_data`. Platform-only
 * extras (Meta `fbc`/`fbp`, Pinterest `click_id`/`hashed_maids`) are layered on
 * by the platform-specific builder later.
 */
export interface UserData {
  /** hashed email */
  em?: string;
  /** hashed phone */
  ph?: string;
  /** hashed first name */
  fn?: string;
  /** hashed last name */
  ln?: string;
  /** hashed city */
  ct?: string;
  /** hashed state/region */
  st?: string;
  /** hashed zip/postal code */
  zp?: string;
  /** hashed country */
  country?: string;
  /** plaintext IP (never hashed) */
  client_ip_address?: string;
  /** plaintext user agent (never hashed) */
  client_user_agent?: string;
}

/**
 * Build the shared, hashed `user_data` object from raw identifiers.
 *
 * - Hashes email/phone/name/city/state/zip/country (SHA-256, normalized first).
 * - Passes IP and user agent through as plaintext (they are not hashed).
 * - Omits any field that is empty/nullish, so we never emit empty hashes.
 */
export function buildUserData(raw: RawUserData): UserData {
  const userData: UserData = {};

  const em = normalizeAndHash(raw.email);
  if (em) userData.em = em;

  const ph = hashPhone(raw.phone);
  if (ph) userData.ph = ph;

  const fn = normalizeAndHash(raw.firstName);
  if (fn) userData.fn = fn;

  const ln = normalizeAndHash(raw.lastName);
  if (ln) userData.ln = ln;

  const ct = hashCity(raw.city);
  if (ct) userData.ct = ct;

  const st = normalizeAndHash(raw.state);
  if (st) userData.st = st;

  const zp = normalizeAndHash(raw.zip);
  if (zp) userData.zp = zp;

  const country = normalizeAndHash(raw.country);
  if (country) userData.country = country;

  // Plaintext, captured server-side — never hashed.
  const ip = raw.clientIpAddress?.trim();
  if (ip) userData.client_ip_address = ip;

  const ua = raw.clientUserAgent?.trim();
  if (ua) userData.client_user_agent = ua;

  return userData;
}
