const DEFAULT_TIMEOUT_MS = 10_000;

export type Query = Readonly<Record<string, string | number | boolean>>;

export interface RequestOptions {
  readonly headers: Readonly<Record<string, string>>;
  readonly fetch?: typeof globalThis.fetch | undefined;
  readonly timeoutMs?: number | undefined;
}

export type UnreachableReason = 'network' | 'timeout';

/** The client turns the kinds it cannot use into its own errors. */
export type JsonAnswer =
  | { readonly kind: 'json'; readonly body: unknown }
  | { readonly kind: 'not json' }
  | { readonly kind: 'error status'; readonly status: number }
  | { readonly kind: 'unreachable'; readonly reason: UnreachableReason };

/** Built by hand, since React Native's own URLSearchParams has been incomplete. */
export function queryText(query: Query): string {
  return Object.entries(query)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
}

/** Never throws, since the text of what `fetch` throws can hold the address, and so a location. */
export async function askJson(
  url: string,
  { headers, fetch = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS }: RequestOptions,
): Promise<JsonAnswer> {
  const abort = new AbortController();
  const timer = setTimeout(() => {
    abort.abort();
  }, timeoutMs);
  let text: string;
  try {
    // Following a redirect could hand the key to another server.
    // Workers with a compatibility date before 2026-12-22 refuse 'error'.
    const response = await fetch(url, { headers, redirect: 'manual', signal: abort.signal });
    // An error's body goes unread, so one that stalls cannot hide the status.
    if (response.status !== 200) {
      return { kind: 'error status', status: response.status };
    }
    text = await response.text();
  } catch {
    return { kind: 'unreachable', reason: abort.signal.aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
    // Frees the connection of an answer left unread.
    abort.abort();
  }
  try {
    return { kind: 'json', body: JSON.parse(text) as unknown };
  } catch {
    return { kind: 'not json' };
  }
}
