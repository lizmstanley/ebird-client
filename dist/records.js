import { isLatitude, isLongitude, isRecord } from "./checks.js";
const isText = (value) => typeof value === 'string';
const isId = (value) => typeof value === 'string' && value !== '';
const isOptional = (value, type) => value === undefined || typeof value === type;
const isOptionalCount = (value) => value === undefined || (Number.isInteger(value) && Number(value) >= 0);
export function isHotspot(value) {
    return (isRecord(value) &&
        isId(value.locId) &&
        isText(value.locName) &&
        isLatitude(value.lat) &&
        isLongitude(value.lng) &&
        isOptionalCount(value.numSpeciesAllTime) &&
        isOptional(value.latestObsDt, 'string'));
}
export function isReport(value) {
    return (isRecord(value) &&
        [value.speciesCode, value.locId, value.subId].every(isId) &&
        [value.comName, value.sciName, value.locName, value.obsDt].every(isText) &&
        isLatitude(value.lat) &&
        isLongitude(value.lng) &&
        isOptionalCount(value.howMany) &&
        isOptional(value.obsValid, 'boolean') &&
        isOptional(value.obsReviewed, 'boolean'));
}
export function toSighting({ locationPrivate, ...report }) {
    return { ...report, isPersonalLocation: locationPrivate !== false };
}
export function isRegion(value) {
    return isRecord(value) && isId(value.code) && isText(value.name);
}
