import { isLatitude, isLongitude } from './checks.ts';
import type { Query } from './request.ts';
import { EbirdInputError } from './errors.ts';

export interface EbirdCircle {
  readonly kind: 'circle';
  readonly lat: number;
  readonly lng: number;
  /** 1 to 50. */
  readonly radiusKm: number;
}

export interface EbirdRegion {
  readonly kind: 'region';
  /** A country, state, or county code, such as US-MN-053. */
  readonly region: string;
}

export interface EbirdLocations {
  readonly kind: 'locations';
  /** The region that holds the locations. */
  readonly region: string;
  /** 1 to 10 location IDs, such as L123456. */
  readonly locationIds: readonly string[];
}

export type EbirdArea = EbirdCircle | EbirdRegion | EbirdLocations;

/** A path under eBird's API address, and what to ask it. */
export interface EbirdPath {
  readonly path: string;
  readonly query: Query;
}

const REGION_CODE = /^[A-Z]{2}(-[A-Z0-9]{1,3}){0,2}$/;
const LOCATION_ID = /^L\d+$/;
const SPECIES_CODE = /^[a-z0-9]+$/;
const MAX_LOCATIONS = 10;
const MAX_RADIUS_KM = 50;
const MAX_BACK_DAYS = 30;

function checkedRegion(region: string): string {
  if (!REGION_CODE.test(region)) throw new EbirdInputError('region');
  return region;
}

export function checkedLocationId(id: string): string {
  if (!LOCATION_ID.test(id)) throw new EbirdInputError('locationIds');
  return id;
}

export function checkedSpeciesCode(code: string): string {
  if (!SPECIES_CODE.test(code)) throw new EbirdInputError('speciesCode');
  return code;
}

export function checkedBackDays(days: number): number {
  if (!Number.isInteger(days) || days < 1 || days > MAX_BACK_DAYS) throw new EbirdInputError('backDays');
  return days;
}

function circleQuery({ lat, lng, radiusKm }: EbirdCircle): Query {
  if (!isLatitude(lat)) throw new EbirdInputError('lat');
  if (!isLongitude(lng)) throw new EbirdInputError('lng');
  if (!(radiusKm >= 1 && radiusKm <= MAX_RADIUS_KM)) throw new EbirdInputError('radiusKm');
  return { lat, lng, dist: radiusKm.toFixed(2) };
}

export function hotspotPath(area: EbirdCircle | EbirdRegion): EbirdPath {
  return area.kind === 'circle'
    ? { path: 'ref/hotspot/geo', query: circleQuery(area) }
    : { path: `ref/hotspot/${checkedRegion(area.region)}`, query: {} };
}

/** @param list which sightings: `recent`, `recent/notable`, or `recent/<species code>` */
export function sightingsPath(area: EbirdArea, list: string): EbirdPath {
  if (area.kind === 'circle') return { path: `data/obs/geo/${list}`, query: circleQuery(area) };
  const path = `data/obs/${checkedRegion(area.region)}/${list}`;
  if (area.kind === 'region') return { path, query: {} };
  const ids = area.locationIds.map(checkedLocationId);
  if (ids.length < 1 || ids.length > MAX_LOCATIONS) throw new EbirdInputError('locationIds');
  return { path, query: { r: ids.join(',') } };
}
