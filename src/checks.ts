/** Everything `fetch` can send in a header as is. `fetch` would report any other text as a failed connection. */
const HEADER_TEXT = /^[\x20-\x7e\x80-\xff]+$/;

const isWithin = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Math.abs(value) <= limit;

export const isHeaderText = (value: unknown): value is string =>
  typeof value === 'string' && HEADER_TEXT.test(value.trim());
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
export const isLatitude = (value: unknown): value is number => isWithin(value, 90);
export const isLongitude = (value: unknown): value is number => isWithin(value, 180);
