import type { EbirdHotspot, EbirdObservation } from '@lizmstanley/birding-schema/types';
import { isLatitude, isLongitude, isRecord } from './checks.ts';

export type { EbirdHotspot };

export interface EbirdSighting extends EbirdObservation {
  /** True once an eBird reviewer has looked at the report. */
  readonly obsReviewed?: boolean;
  /** True unless eBird says the location is public. A personal location can be someone's home. */
  readonly isPersonalLocation: boolean;
}

type EbirdReport = EbirdObservation & { readonly obsReviewed?: boolean; readonly locationPrivate?: unknown };

const isText = (value: unknown): boolean => typeof value === 'string';
const isId = (value: unknown): boolean => typeof value === 'string' && value !== '';
const isOptional = (value: unknown, type: 'boolean' | 'string'): boolean =>
  value === undefined || typeof value === type;
const isOptionalCount = (value: unknown): boolean =>
  value === undefined || (Number.isInteger(value) && Number(value) >= 0);

export function isHotspot(value: unknown): value is EbirdHotspot {
  return (
    isRecord(value) &&
    isId(value.locId) &&
    isText(value.locName) &&
    isLatitude(value.lat) &&
    isLongitude(value.lng) &&
    isOptionalCount(value.numSpeciesAllTime) &&
    isOptional(value.latestObsDt, 'string')
  );
}

export function isReport(value: unknown): value is EbirdReport {
  return (
    isRecord(value) &&
    [value.speciesCode, value.locId, value.subId].every(isId) &&
    [value.comName, value.sciName, value.locName, value.obsDt].every(isText) &&
    isLatitude(value.lat) &&
    isLongitude(value.lng) &&
    isOptionalCount(value.howMany) &&
    isOptional(value.obsValid, 'boolean') &&
    isOptional(value.obsReviewed, 'boolean')
  );
}

export function toSighting({ locationPrivate, ...report }: EbirdReport): EbirdSighting {
  return { ...report, isPersonalLocation: locationPrivate !== false };
}

export function isRegion(value: unknown): value is { code: string; name: string } {
  return isRecord(value) && isId(value.code) && isText(value.name);
}
