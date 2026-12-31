/** Everything `fetch` can send in a header as is. `fetch` would report any other text as a failed connection. */
const HEADER_TEXT = /^[\x20-\x7e\x80-\xff]+$/;
const isWithin = (value, limit) => typeof value === 'number' && Math.abs(value) <= limit;
export const isHeaderText = (value) => typeof value === 'string' && HEADER_TEXT.test(value.trim());
export const isRecord = (value) => typeof value === 'object' && value !== null;
export const isLatitude = (value) => isWithin(value, 90);
export const isLongitude = (value) => isWithin(value, 180);
