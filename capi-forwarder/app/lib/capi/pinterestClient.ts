import type {PinterestEventsRequestBody} from "./pinterestEvent";

export interface PinterestEventResult {
  status: string;
  error_message?: string;
  warning_message?: string;
}

export interface PinterestEventsResponse {
  num_events_processed?: number;
  num_events_received?: number;
  events?: PinterestEventResult[];
  /** Present on error responses instead of the fields above. */
  code?: number;
  message?: string;
}

export interface SendPinterestEventOptions {
  adAccountId: string;
  accessToken: string;
  body: PinterestEventsRequestBody;
  /** Append `?test=true` so this doesn't count as a real conversion. */
  test?: boolean;
}

export interface SendPinterestEventResult {
  ok: boolean;
  status: number;
  result: PinterestEventsResponse;
}

/**
 * POST a built event payload to `/v5/ad_accounts/{ad_account_id}/events`.
 * Shared by the manual test script (Day 5) and the collect endpoint (Day 6)
 * so both send requests the same way.
 */
export async function sendPinterestEvent(
  options: SendPinterestEventOptions,
): Promise<SendPinterestEventResult> {
  const url = new URL(
    `https://api.pinterest.com/v5/ad_accounts/${options.adAccountId}/events`,
  );
  if (options.test) url.searchParams.set("test", "true");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.accessToken}`,
    },
    body: JSON.stringify(options.body),
  });

  const result = (await response.json()) as PinterestEventsResponse;
  return {ok: response.ok, status: response.status, result};
}
