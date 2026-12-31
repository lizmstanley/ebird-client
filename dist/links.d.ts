/** eBird's terms ask for this wherever its data shows, with the link when possible. */
export declare const EBIRD_CREDIT: {
    readonly text: "Data from eBird.org";
    readonly url: "https://ebird.org";
};
/** Where a user gets their own key. */
export declare const EBIRD_KEY_REQUEST_URL = "https://ebird.org/api/keygen";
/** @param subId a sighting's `subId` */
export declare function ebirdChecklistUrl(subId: string): string;
/** @param locId a hotspot's `locId` */
export declare function ebirdHotspotUrl(locId: string): string;
