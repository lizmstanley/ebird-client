const SITE_URL = 'https://ebird.org';
/** eBird's terms ask for this wherever its data shows, with the link when possible. */
export const EBIRD_CREDIT = { text: 'Data from eBird.org', url: SITE_URL };
/** Where a user gets their own key. */
export const EBIRD_KEY_REQUEST_URL = `${SITE_URL}/api/keygen`;
/** @param subId a sighting's `subId` */
export function ebirdChecklistUrl(subId) {
    return `${SITE_URL}/checklist/${encodeURIComponent(subId)}`;
}
/** @param locId a hotspot's `locId` */
export function ebirdHotspotUrl(locId) {
    return `${SITE_URL}/hotspot/${encodeURIComponent(locId)}`;
}
