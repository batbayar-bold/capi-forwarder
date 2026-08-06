import type {UserData} from "./userData";

/**
 * Pinterest CAPI standard e-commerce event names. Pinterest only defines
 * `add_to_cart` and `checkout` for this category — unlike Meta's broader set.
 */
export type PinterestEventName = "add_to_cart" | "checkout";

export type PinterestActionSource = "web" | "app_android" | "app_ios" | "offline";

export interface PinterestCustomData {
  currency: string;
  value: string;
  order_id?: string;
  content_ids?: string[];
  num_items?: number;
}

export interface BuildPinterestEventInput {
  eventName: PinterestEventName;
  /** Unix seconds. */
  eventTime: number;
  /** Same value the browser pixel sends — this is the dedup key. */
  eventId: string;
  userData: UserData;
  customData: PinterestCustomData;
  actionSource?: PinterestActionSource;
}

/**
 * Pinterest's `user_data` shape, unlike Meta's, sends each hashed identifier
 * as an array (it supports matching against multiple emails/phones per
 * event). `client_ip_address`/`client_user_agent` stay plain strings.
 * https://developers.pinterest.com/docs/api/v5/events-create/
 */
export interface PinterestUserData {
  em?: string[];
  ph?: string[];
  fn?: string[];
  ln?: string[];
  ct?: string[];
  st?: string[];
  zp?: string[];
  country?: string[];
  client_ip_address?: string;
  client_user_agent?: string;
}

/**
 * Body for `POST /v5/ad_accounts/{ad_account_id}/events`.
 * https://developers.pinterest.com/docs/api/v5/events-create/
 *
 * Unlike Meta, Pinterest has no `test_event_code` body field — test requests
 * are marked by appending `?test=true` to the endpoint URL instead.
 */
export interface PinterestEventsRequestBody {
  data: Array<{
    event_name: PinterestEventName;
    action_source: PinterestActionSource;
    event_time: number;
    event_id: string;
    user_data: PinterestUserData;
    custom_data: PinterestCustomData;
  }>;
}

/**
 * Adapt the shared (Meta/Pinterest) {@link UserData} into Pinterest's
 * array-wrapped `user_data` shape. This is the one real delta between the two
 * platforms' user_data schema — everything else (key names, hashing) is
 * shared via Day 4's `buildUserData()`.
 */
function toPinterestUserData(userData: UserData): PinterestUserData {
  const out: PinterestUserData = {};

  if (userData.em) out.em = [userData.em];
  if (userData.ph) out.ph = [userData.ph];
  if (userData.fn) out.fn = [userData.fn];
  if (userData.ln) out.ln = [userData.ln];
  if (userData.ct) out.ct = [userData.ct];
  if (userData.st) out.st = [userData.st];
  if (userData.zp) out.zp = [userData.zp];
  if (userData.country) out.country = [userData.country];
  if (userData.client_ip_address) out.client_ip_address = userData.client_ip_address;
  if (userData.client_user_agent) out.client_user_agent = userData.client_user_agent;

  return out;
}

/**
 * Wrap the shared (Meta/Pinterest) {@link UserData} and event details into the
 * Pinterest v5 events payload. Reuses Day 4's `buildUserData()` output,
 * adapted to Pinterest's array-wrapped user_data via {@link toPinterestUserData}.
 */
export function buildPinterestEvent(
  input: BuildPinterestEventInput,
): PinterestEventsRequestBody {
  return {
    data: [
      {
        event_name: input.eventName,
        action_source: input.actionSource ?? "web",
        event_time: input.eventTime,
        event_id: input.eventId,
        user_data: toPinterestUserData(input.userData),
        custom_data: input.customData,
      },
    ],
  };
}
