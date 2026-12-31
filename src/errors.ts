export type EbirdEndpoint = 'hotspots' | 'recent' | 'notable' | 'species' | 'place' | 'key check';

/** Which value the caller got wrong. */
export type EbirdInputField = 'lat' | 'lng' | 'radiusKm' | 'backDays' | 'region' | 'locationIds' | 'speciesCode';

// The errors below drop the original error on purpose. Its text can hold the request address, and so a location, or a
// piece of the answer.

/** eBird's terms bar commercial use without Cornell's written permission, whoever owns the key. */
export class EbirdCommercialUseError extends Error {
  override readonly name = 'EbirdCommercialUseError';

  constructor() {
    super('eBird: needs use "noncommercial". Commercial use needs written permission from Cornell');
  }
}

/** The key is empty or has a character that a request header cannot carry. */
export class EbirdKeyUnsendableError extends Error {
  override readonly name = 'EbirdKeyUnsendableError';

  constructor() {
    super('eBird: the key cannot be sent');
  }
}

export class EbirdInputError extends Error {
  override readonly name = 'EbirdInputError';
  readonly field: EbirdInputField;

  constructor(field: EbirdInputField) {
    super(`eBird: ${field} is not a value eBird takes`);
    this.field = field;
  }
}

export class EbirdKeyRejectedError extends Error {
  override readonly name = 'EbirdKeyRejectedError';
  readonly endpoint: EbirdEndpoint;

  constructor(endpoint: EbirdEndpoint) {
    super(`eBird ${endpoint}: the key was rejected`);
    this.endpoint = endpoint;
  }
}

export class EbirdTooManyRequestsError extends Error {
  override readonly name = 'EbirdTooManyRequestsError';
  readonly endpoint: EbirdEndpoint;

  constructor(endpoint: EbirdEndpoint) {
    super(`eBird ${endpoint}: too many requests`);
    this.endpoint = endpoint;
  }
}

/** No connection, or no full answer in time. */
export class EbirdUnreachableError extends Error {
  override readonly name = 'EbirdUnreachableError';
  readonly endpoint: EbirdEndpoint;
  readonly reason: 'network' | 'timeout';

  constructor(endpoint: EbirdEndpoint, reason: 'network' | 'timeout') {
    super(`eBird ${endpoint}: could not be reached (${reason})`);
    this.endpoint = endpoint;
    this.reason = reason;
  }
}

export class EbirdStatusError extends Error {
  override readonly name = 'EbirdStatusError';
  readonly endpoint: EbirdEndpoint;
  readonly status: number;

  constructor(endpoint: EbirdEndpoint, status: number) {
    super(`eBird ${endpoint}: status ${String(status)}`);
    this.endpoint = endpoint;
    this.status = status;
  }
}

export class EbirdUnreadableAnswerError extends Error {
  override readonly name = 'EbirdUnreadableAnswerError';
  readonly endpoint: EbirdEndpoint;

  constructor(endpoint: EbirdEndpoint) {
    super(`eBird ${endpoint}: the answer is not what eBird documents`);
    this.endpoint = endpoint;
  }
}
