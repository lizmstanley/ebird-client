export type EbirdEndpoint = 'hotspots' | 'recent' | 'notable' | 'species' | 'place' | 'key check';
/** Which value the caller got wrong. */
export type EbirdInputField = 'lat' | 'lng' | 'radiusKm' | 'backDays' | 'region' | 'locationIds' | 'speciesCode';
/** eBird's terms bar commercial use without Cornell's written permission, whoever owns the key. */
export declare class EbirdCommercialUseError extends Error {
    readonly name = "EbirdCommercialUseError";
    constructor();
}
/** The key is empty or has a character that a request header cannot carry. */
export declare class EbirdKeyUnsendableError extends Error {
    readonly name = "EbirdKeyUnsendableError";
    constructor();
}
export declare class EbirdInputError extends Error {
    readonly name = "EbirdInputError";
    readonly field: EbirdInputField;
    constructor(field: EbirdInputField);
}
export declare class EbirdKeyRejectedError extends Error {
    readonly name = "EbirdKeyRejectedError";
    readonly endpoint: EbirdEndpoint;
    constructor(endpoint: EbirdEndpoint);
}
export declare class EbirdTooManyRequestsError extends Error {
    readonly name = "EbirdTooManyRequestsError";
    readonly endpoint: EbirdEndpoint;
    constructor(endpoint: EbirdEndpoint);
}
/** No connection, or no full answer in time. */
export declare class EbirdUnreachableError extends Error {
    readonly name = "EbirdUnreachableError";
    readonly endpoint: EbirdEndpoint;
    readonly reason: 'network' | 'timeout';
    constructor(endpoint: EbirdEndpoint, reason: 'network' | 'timeout');
}
export declare class EbirdStatusError extends Error {
    readonly name = "EbirdStatusError";
    readonly endpoint: EbirdEndpoint;
    readonly status: number;
    constructor(endpoint: EbirdEndpoint, status: number);
}
export declare class EbirdUnreadableAnswerError extends Error {
    readonly name = "EbirdUnreadableAnswerError";
    readonly endpoint: EbirdEndpoint;
    constructor(endpoint: EbirdEndpoint);
}
