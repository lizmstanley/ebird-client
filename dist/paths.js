import { isLatitude, isLongitude } from "./checks.js";
import { EbirdInputError } from "./errors.js";
const REGION_CODE = /^[A-Z]{2}(-[A-Z0-9]{1,3}){0,2}$/;
const LOCATION_ID = /^L\d+$/;
const SPECIES_CODE = /^[a-z0-9]+$/;
const MAX_LOCATIONS = 10;
const MAX_RADIUS_KM = 50;
const MAX_BACK_DAYS = 30;
function checkedRegion(region) {
    if (!REGION_CODE.test(region))
        throw new EbirdInputError('region');
    return region;
}
export function checkedLocationId(id) {
    if (!LOCATION_ID.test(id))
        throw new EbirdInputError('locationIds');
    return id;
}
export function checkedSpeciesCode(code) {
    if (!SPECIES_CODE.test(code))
        throw new EbirdInputError('speciesCode');
    return code;
}
export function checkedBackDays(days) {
    if (!Number.isInteger(days) || days < 1 || days > MAX_BACK_DAYS)
        throw new EbirdInputError('backDays');
    return days;
}
function circleQuery({ lat, lng, radiusKm }) {
    if (!isLatitude(lat))
        throw new EbirdInputError('lat');
    if (!isLongitude(lng))
        throw new EbirdInputError('lng');
    if (!(radiusKm >= 1 && radiusKm <= MAX_RADIUS_KM))
        throw new EbirdInputError('radiusKm');
    return { lat, lng, dist: radiusKm.toFixed(2) };
}
export function hotspotPath(area) {
    return area.kind === 'circle'
        ? { path: 'ref/hotspot/geo', query: circleQuery(area) }
        : { path: `ref/hotspot/${checkedRegion(area.region)}`, query: {} };
}
/** @param list which sightings: `recent`, `recent/notable`, or `recent/<species code>` */
export function sightingsPath(area, list) {
    if (area.kind === 'circle')
        return { path: `data/obs/geo/${list}`, query: circleQuery(area) };
    const path = `data/obs/${checkedRegion(area.region)}/${list}`;
    if (area.kind === 'region')
        return { path, query: {} };
    const ids = area.locationIds.map(checkedLocationId);
    if (ids.length < 1 || ids.length > MAX_LOCATIONS)
        throw new EbirdInputError('locationIds');
    return { path, query: { r: ids.join(',') } };
}
