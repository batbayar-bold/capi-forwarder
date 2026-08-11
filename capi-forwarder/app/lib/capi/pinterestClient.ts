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
  /** Extra attempts after the first on network errors / 5xx. Default 2. */
  maxRetries?: number;
  /** Base backoff in ms (doubles each attempt). Default 300. Set 0 in tests. */
  retryDelayMs?: number;
}

export interface SendPinterestEventResult {
  ok: boolean;
  status: number;
  result: PinterestEventsResponse;
}

const delay = (ms: number) =>
  ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();

/**
 * POST a built event payload to `/v5/ad_accounts/{ad_account_id}/events`.
 * Shared by the manual test script (Day 5) and the collect endpoint (Day 6)
 * so both send requests the same way.
 *
 * Retries transient failures (network errors and 5xx) with exponential
 * backoff. 4xx responses are returned immediately — they won't succeed on
 * retry (e.g. 953 "missing identity"). Never throws: failures surface via
 * `ok`/`status` so the caller can log and move on.
 */
export async function sendPinterestEvent(
  options: SendPinterestEventOptions,
): Promise<SendPinterestEventResult> {
  const {maxRetries = 2, retryDelayMs = 300} = options;
  const url = new URL(
    `https://api.pinterest.com/v5/ad_accounts/${options.adAccountId}/events`,
  );
  if (options.test) url.searchParams.set("test", "true");

  const requestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.accessToken}`,
    },
    body: JSON.stringify(options.body),
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const lastAttempt = attempt === maxRetries;
    try {
      const response = await fetch(url, requestInit);

      // Success or client error (4xx): return as-is, no retry.
      if (response.ok || response.status < 500) {
        const result = (await response.json()) as PinterestEventsResponse;
        return {ok: response.ok, status: response.status, result};
      }

      // 5xx: retryable.
      if (lastAttempt) {
        const result = (await response
          .json()
          .catch(() => ({}))) as PinterestEventsResponse;
        return {ok: false, status: response.status, result};
      }
      console.warn(
        `[pinterest] ${response.status} on attempt ${attempt + 1}, retrying`,
      );
    } catch (error) {
      // Network error: retryable.
      if (lastAttempt) {
        console.error("[pinterest] request failed after retries", error);
        return {ok: false, status: 0, result: {message: String(error)}};
      }
      console.warn(
        `[pinterest] network error on attempt ${attempt + 1}, retrying`,
      );
    }

    await delay(retryDelayMs * 2 ** attempt);
  }

  // Unreachable (loop always returns on the last attempt); satisfies the type.
  return {ok: false, status: 0, result: {message: "unreachable"}};
}
