import { isHeaderText } from './checks.ts';
import { askJson, queryText, type Query } from './request.ts';
import {
  EbirdCommercialUseError,
  EbirdKeyRejectedError,
  EbirdKeyUnsendableError,
  EbirdStatusError,
  EbirdTooManyRequestsError,
  EbirdUnreachableError,
  EbirdUnreadableAnswerError,
  type EbirdEndpoint,
} from './errors.ts';
import {
  checkedBackDays,
  checkedLocationId,
  checkedSpeciesCode,
  hotspotPath,
  sightingsPath,
  type EbirdArea,
  type EbirdCircle,
  type EbirdPath,
  type EbirdRegion,
} from './paths.ts';
import { isHotspot, isRegion, isReport, toSighting, type EbirdHotspot, type EbirdSighting } from './records.ts';

const API_URL = 'https://api.ebird.org/v2';
/** Delaware's three counties: the smallest answer that needs a valid key and no location. */
const KEY_CHECK: EbirdPath = { path: 'ref/region/list/subnational2/US-DE', query: {} };
const HOTSPOTS_ONLY: Query = { hotspot: true };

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

type SendRequest = (endpoint: EbirdEndpoint, request: EbirdPath) => Promise<unknown>;

/** @returns whether a request can carry the key. It says nothing about whether eBird accepts it. */
export function isSendableEbirdKey(apiKey: unknown): boolean {
  return isHeaderText(apiKey);
}

function requestSender({ apiKey, fetch, timeoutMs }: EbirdClientOptions): SendRequest {
  const headers = { 'X-eBirdApiToken': apiKey.trim() };

  return async (endpoint, { path, query }) => {
    const url = `${API_URL}/${path}?${queryText({ ...query, fmt: 'json' })}`;
    const answer = await askJson(url, { headers, fetch, timeoutMs });
    switch (answer.kind) {
      case 'json':
        return answer.body;
      case 'not json':
        throw new EbirdUnreadableAnswerError(endpoint);
      case 'unreachable':
        throw new EbirdUnreachableError(endpoint, answer.reason);
      case 'error status':
        if (answer.status === 403) throw new EbirdKeyRejectedError(endpoint);
        if (answer.status === 429) throw new EbirdTooManyRequestsError(endpoint);
        throw new EbirdStatusError(endpoint, answer.status);
    }
  };
}

/**
 * @throws EbirdCommercialUseError when `use` is anything but `noncommercial`
 * @throws EbirdKeyUnsendableError when a request cannot carry the key
 */
export function createEbirdClient(options: EbirdClientOptions): EbirdClient {
  // Plain JavaScript, or a setting read at run time, gets past the type.
  if ((options.use as string) !== 'noncommercial') throw new EbirdCommercialUseError();
  if (!isSendableEbirdKey(options.apiKey)) throw new EbirdKeyUnsendableError();
  const send = requestSender(options);

  /** Skips a record it cannot read, so that one odd record does not cost the rest. */
  async function list<T>(
    endpoint: EbirdEndpoint,
    request: EbirdPath,
    isItem: (value: unknown) => value is T,
  ): Promise<T[]> {
    const answer = await send(endpoint, request);
    if (!Array.isArray(answer)) throw new EbirdUnreadableAnswerError(endpoint);
    const items = (answer as unknown[]).filter(isItem);
    if (items.length === 0 && answer.length > 0) throw new EbirdUnreadableAnswerError(endpoint);
    return items;
  }

  /** @param publicOnly what to add to the request so that eBird itself leaves personal locations out */
  async function sightings(
    endpoint: EbirdEndpoint,
    { path, query }: EbirdPath,
    { backDays, personalLocations = 'leave out' }: EbirdSightingOptions,
    publicOnly: Query = {},
  ): Promise<EbirdSighting[]> {
    const isKeepingAll = personalLocations === 'keep';
    const request = { path, query: { ...query, back: checkedBackDays(backDays), ...(isKeepingAll ? {} : publicOnly) } };
    const found = (await list(endpoint, request, isReport)).map(toSighting);
    return isKeepingAll ? found : found.filter((sighting) => !sighting.isPersonalLocation);
  }

  return {
    hotspots: async (area) => list('hotspots', hotspotPath(area), isHotspot),

    // eBird sends one report for each species, so a newer report from a yard would hide the one from a hotspot.
    // Named locations are the caller's own pick, so they are asked for as named.
    recentSightings: async (area, options) =>
      sightings('recent', sightingsPath(area, 'recent'), options, area.kind === 'locations' ? {} : HOTSPOTS_ONLY),

    notableSightings: async (area, options) => {
      const { path, query } = sightingsPath(area, 'recent/notable');
      return sightings('notable', { path, query: { ...query, detail: 'simple', includeProvisional: true } }, options);
    },

    speciesSightings: async (speciesCode, area, options) =>
      sightings('species', sightingsPath(area, `recent/${checkedSpeciesCode(speciesCode)}`), options, HOTSPOTS_ONLY),

    sightingsAtPlace: async (locationId, options) =>
      sightings('place', { path: `data/obs/${checkedLocationId(locationId)}/recent`, query: {} }, options),

    checkKey: async () => {
      try {
        await list('key check', KEY_CHECK, isRegion);
        return 'accepted';
      } catch (err) {
        return err instanceof EbirdKeyRejectedError ? 'rejected' : 'unchecked';
      }
    },
  };
}
