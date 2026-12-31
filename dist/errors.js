// The errors below drop the original error on purpose. Its text can hold the request address, and so a location, or a
// piece of the answer.
/** eBird's terms bar commercial use without Cornell's written permission, whoever owns the key. */
export class EbirdCommercialUseError extends Error {
    name = 'EbirdCommercialUseError';
    constructor() {
        super('eBird: needs use "noncommercial". Commercial use needs written permission from Cornell');
    }
}
/** The key is empty or has a character that a request header cannot carry. */
export class EbirdKeyUnsendableError extends Error {
    name = 'EbirdKeyUnsendableError';
    constructor() {
        super('eBird: the key cannot be sent');
    }
}
export class EbirdInputError extends Error {
    name = 'EbirdInputError';
    field;
    constructor(field) {
        super(`eBird: ${field} is not a value eBird takes`);
        this.field = field;
    }
}
export class EbirdKeyRejectedError extends Error {
    name = 'EbirdKeyRejectedError';
    endpoint;
    constructor(endpoint) {
        super(`eBird ${endpoint}: the key was rejected`);
        this.endpoint = endpoint;
    }
}
export class EbirdTooManyRequestsError extends Error {
    name = 'EbirdTooManyRequestsError';
    endpoint;
    constructor(endpoint) {
        super(`eBird ${endpoint}: too many requests`);
        this.endpoint = endpoint;
    }
}
/** No connection, or no full answer in time. */
export class EbirdUnreachableError extends Error {
    name = 'EbirdUnreachableError';
    endpoint;
    reason;
    constructor(endpoint, reason) {
        super(`eBird ${endpoint}: could not be reached (${reason})`);
        this.endpoint = endpoint;
        this.reason = reason;
    }
}
export class EbirdStatusError extends Error {
    name = 'EbirdStatusError';
    endpoint;
    status;
    constructor(endpoint, status) {
        super(`eBird ${endpoint}: status ${String(status)}`);
        this.endpoint = endpoint;
        this.status = status;
    }
}
export class EbirdUnreadableAnswerError extends Error {
    name = 'EbirdUnreadableAnswerError';
    endpoint;
    constructor(endpoint) {
        super(`eBird ${endpoint}: the answer is not what eBird documents`);
        this.endpoint = endpoint;
    }
}
