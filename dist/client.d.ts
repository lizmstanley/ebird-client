import { type EbirdArea, type EbirdCircle, type EbirdRegion } from './paths.ts';
import { type EbirdHotspot, type EbirdSighting } from './records.ts';
export interface EbirdClientOptions {
    /** eBird allows noncommercial use only, even when users enter their own keys. */
    readonly use: 'noncommercial';
    readonly apiKey: string;
    readonly fetch?: typeof globalThis.fetch;
    /** 10 seconds when left out. */
    readonly timeoutMs?: number;
}
export interface EbirdSightingOptions {
    /** 1 to 30. */
    readonly backDays: number;
    /** `keep` also returns reports from personal locations, which can be someone's home. */
    readonly personalLocations?: 'leave out' | 'keep';
}
/** `unchecked`: eBird could not be reached, or its answer said nothing about the key. */
export type EbirdKeyCheck = 'accepted' | 'rejected' | 'unchecked';
export interface EbirdClient {
    hotspots(area: EbirdCircle | EbirdRegion): Promise<EbirdHotspot[]>;
    /** The newest report of each species in the area. */
    recentSightings(area: EbirdArea, options: EbirdSightingOptions): Promise<EbirdSighting[]>;
    /** Every report eBird marks as rare for the place or season, those still waiting for review included. */
    notableSightings(area: EbirdArea, options: EbirdSightingOptions): Promise<EbirdSighting[]>;
    /** The newest report of one species at each place in the circle. */
    speciesSightings(speciesCode: string, area: EbirdCircle, options: EbirdSightingOptions): Promise<EbirdSighting[]>;
    /** The newest report of each species at one place. */
    sightingsAtPlace(locationId: string, options: EbirdSightingOptions): Promise<EbirdSighting[]>;
    checkKey(): Promise<EbirdKeyCheck>;
}
/** @returns whether a request can carry the key. It says nothing about whether eBird accepts it. */
export declare function isSendableEbirdKey(apiKey: unknown): boolean;
/**
 * @throws EbirdCommercialUseError when `use` is anything but `noncommercial`
 * @throws EbirdKeyUnsendableError when a request cannot carry the key
 */
export declare function createEbirdClient(options: EbirdClientOptions): EbirdClient;
