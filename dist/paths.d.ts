import type { Query } from './request.ts';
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
export declare function checkedLocationId(id: string): string;
export declare function checkedSpeciesCode(code: string): string;
export declare function checkedBackDays(days: number): number;
export declare function hotspotPath(area: EbirdCircle | EbirdRegion): EbirdPath;
/** @param list which sightings: `recent`, `recent/notable`, or `recent/<species code>` */
export declare function sightingsPath(area: EbirdArea, list: string): EbirdPath;
