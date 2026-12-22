const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

interface FetchOptions extends RequestInit {
  /** Request timeout in milliseconds. Default: 10000 */
  timeout?: number;
}

export class APIError extends Error {
  constructor(
    public override message: string,
    public status: number,
    public url: string
  ) {
    super(message);
    this.name = "APIError";
  }
}

/**
 * Fetch wrapper with automatic retry, exponential backoff, and per-request timeout.
 * Retries on 429 (rate limit) and 5xx (server errors).
 */
export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {},
  retries = MAX_RETRIES
): Promise<Response> {
  const { timeout = 10_000, ...fetchOptions } = options;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Rate limited — wait and retry
    if (response.status === 429) {
      if (retries <= 0) throw new APIError("Rate limit exceeded", 429, url);
      const retryAfter = response.headers.get("Retry-After");
      const waitMs = retryAfter
        ? parseInt(retryAfter) * 1000
        : INITIAL_BACKOFF_MS * Math.pow(2, MAX_RETRIES - retries);
      console.warn(`[API] 429 on ${url}. Retrying in ${waitMs}ms…`);
      await sleep(waitMs);
      return fetchWithRetry(url, options, retries - 1);
    }

    // Server error — retry with backoff
    if (response.status >= 500) {
      if (retries <= 0)
        throw new APIError(`Server error ${response.status}`, response.status, url);
      const waitMs = INITIAL_BACKOFF_MS * Math.pow(2, MAX_RETRIES - retries);
      console.warn(`[API] ${response.status} on ${url}. Retrying in ${waitMs}ms…`);
      await sleep(waitMs);
      return fetchWithRetry(url, options, retries - 1);
    }

    if (!response.ok) {
      throw new APIError(`HTTP ${response.status}`, response.status, url);
    }

    return response;
  } catch (error: any) {
    if (retries <= 0) throw error;

    // Don't retry 4xx errors (except 429) or intentional aborts
    if (error instanceof APIError && error.status < 500 && error.status !== 429)
      throw error;
    if (error.name === "AbortError" && options.signal?.aborted) throw error;

    const waitMs = INITIAL_BACKOFF_MS * Math.pow(2, MAX_RETRIES - retries);
    console.warn(`[API] Error on ${url}: ${error.message}. Retrying in ${waitMs}ms…`);
    await sleep(waitMs);
    return fetchWithRetry(url, options, retries - 1);
  }
}

/** Validate a Codeforces handle by calling the CF API. */
export async function validateCFHandle(handle: string): Promise<boolean> {
  try {
    const res = await fetchWithRetry(
      `https://codeforces.com/api/user.info?handles=${handle}`,
      { next: { revalidate: 3600 } } as any
    );
    const data = await res.json();
    return data.status === "OK";
  } catch {
    return false;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
