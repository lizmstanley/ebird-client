import { isHeaderText } from "./checks.js";
import { askJson, queryText } from "./request.js";
import { EbirdCommercialUseError, EbirdKeyRejectedError, EbirdKeyUnsendableError, EbirdStatusError, EbirdTooManyRequestsError, EbirdUnreachableError, EbirdUnreadableAnswerError, } from "./errors.js";
import { checkedBackDays, checkedLocationId, checkedSpeciesCode, hotspotPath, sightingsPath, } from "./paths.js";
import { isHotspot, isRegion, isReport, toSighting } from "./records.js";
const API_URL = 'https://api.ebird.org/v2';
/** Delaware's three counties: the smallest answer that needs a valid key and no location. */
const KEY_CHECK = { path: 'ref/region/list/subnational2/US-DE', query: {} };
const HOTSPOTS_ONLY = { hotspot: true };
/** @returns whether a request can carry the key. It says nothing about whether eBird accepts it. */
export function isSendableEbirdKey(apiKey) {
    return isHeaderText(apiKey);
}
function requestSender({ apiKey, fetch, timeoutMs }) {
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
                if (answer.status === 403)
                    throw new EbirdKeyRejectedError(endpoint);
                if (answer.status === 429)
                    throw new EbirdTooManyRequestsError(endpoint);
                throw new EbirdStatusError(endpoint, answer.status);
        }
    };
}
/**
 * @throws EbirdCommercialUseError when `use` is anything but `noncommercial`
 * @throws EbirdKeyUnsendableError when a request cannot carry the key
 */
export function createEbirdClient(options) {
    // Plain JavaScript, or a setting read at run time, gets past the type.
    if (options.use !== 'noncommercial')
        throw new EbirdCommercialUseError();
    if (!isSendableEbirdKey(options.apiKey))
        throw new EbirdKeyUnsendableError();
    const send = requestSender(options);
    /** Skips a record it cannot read, so that one odd record does not cost the rest. */
    async function list(endpoint, request, isItem) {
        const answer = await send(endpoint, request);
        if (!Array.isArray(answer))
            throw new EbirdUnreadableAnswerError(endpoint);
        const items = answer.filter(isItem);
        if (items.length === 0 && answer.length > 0)
            throw new EbirdUnreadableAnswerError(endpoint);
        return items;
    }
    /** @param publicOnly what to add to the request so that eBird itself leaves personal locations out */
    async function sightings(endpoint, { path, query }, { backDays, personalLocations = 'leave out' }, publicOnly = {}) {
        const isKeepingAll = personalLocations === 'keep';
        const request = { path, query: { ...query, back: checkedBackDays(backDays), ...(isKeepingAll ? {} : publicOnly) } };
        const found = (await list(endpoint, request, isReport)).map(toSighting);
        return isKeepingAll ? found : found.filter((sighting) => !sighting.isPersonalLocation);
    }
    return {
        hotspots: async (area) => list('hotspots', hotspotPath(area), isHotspot),
        // eBird sends one report for each species, so a newer report from a yard would hide the one from a hotspot.
        // Named locations are the caller's own pick, so they are asked for as named.
        recentSightings: async (area, options) => sightings('recent', sightingsPath(area, 'recent'), options, area.kind === 'locations' ? {} : HOTSPOTS_ONLY),
        notableSightings: async (area, options) => {
            const { path, query } = sightingsPath(area, 'recent/notable');
            return sightings('notable', { path, query: { ...query, detail: 'simple', includeProvisional: true } }, options);
        },
        speciesSightings: async (speciesCode, area, options) => sightings('species', sightingsPath(area, `recent/${checkedSpeciesCode(speciesCode)}`), options, HOTSPOTS_ONLY),
        sightingsAtPlace: async (locationId, options) => sightings('place', { path: `data/obs/${checkedLocationId(locationId)}/recent`, query: {} }, options),
        checkKey: async () => {
            try {
                await list('key check', KEY_CHECK, isRegion);
                return 'accepted';
            }
            catch (err) {
                return err instanceof EbirdKeyRejectedError ? 'rejected' : 'unchecked';
            }
        },
    };
}
