import type { EbirdHotspot, EbirdObservation } from '@lizmstanley/birding-schema/types';
export type { EbirdHotspot };
export interface EbirdSighting extends EbirdObservation {
    /** True once an eBird reviewer has looked at the report. */
    readonly obsReviewed?: boolean;
    /** True unless eBird says the location is public. A personal location can be someone's home. */
    readonly isPersonalLocation: boolean;
}
type EbirdReport = EbirdObservation & {
    readonly obsReviewed?: boolean;
    readonly locationPrivate?: unknown;
};
export declare function isHotspot(value: unknown): value is EbirdHotspot;
export declare function isReport(value: unknown): value is EbirdReport;
export declare function toSighting({ locationPrivate, ...report }: EbirdReport): EbirdSighting;
export declare function isRegion(value: unknown): value is {
    code: string;
    name: string;
};
