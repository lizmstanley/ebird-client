export type Query = Readonly<Record<string, string | number | boolean>>;
export interface RequestOptions {
    readonly headers: Readonly<Record<string, string>>;
    readonly fetch?: typeof globalThis.fetch | undefined;
    readonly timeoutMs?: number | undefined;
}
export type UnreachableReason = 'network' | 'timeout';
/** The client turns the kinds it cannot use into its own errors. */
export type JsonAnswer = {
    readonly kind: 'json';
    readonly body: unknown;
} | {
    readonly kind: 'not json';
} | {
    readonly kind: 'error status';
    readonly status: number;
} | {
    readonly kind: 'unreachable';
    readonly reason: UnreachableReason;
};
/** Built by hand, since React Native's own URLSearchParams has been incomplete. */
export declare function queryText(query: Query): string;
/** Never throws, since the text of what `fetch` throws can hold the address, and so a location. */
export declare function askJson(url: string, { headers, fetch, timeoutMs }: RequestOptions): Promise<JsonAnswer>;
