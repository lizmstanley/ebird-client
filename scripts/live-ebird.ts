import { createEbirdClient, type EbirdCircle } from '../src/index.ts';

// The Old Cedar Avenue Bridge in Bloomington, Minnesota.
const AREA: EbirdCircle = { kind: 'circle', lat: 44.83, lng: -93.2412, radiusKm: 12 };
const SPECIES = 'bkcchi';

const client = createEbirdClient({ use: 'noncommercial', apiKey: process.env.EBIRD_API_KEY ?? '' });

console.log('key:', await client.checkKey());
console.log('hotspots:', (await client.hotspots(AREA)).length);
for (const personalLocations of ['leave out', 'keep'] as const) {
  const options = { backDays: 7, personalLocations };
  const lists = {
    recent: await client.recentSightings(AREA, options),
    notable: await client.notableSightings(AREA, options),
    species: await client.speciesSightings(SPECIES, AREA, options),
  };
  for (const [name, found] of Object.entries(lists)) {
    const personal = found.filter((sighting) => sighting.isPersonalLocation).length;
    console.log(
      `${name}, personal locations ${personalLocations}: ${String(found.length)}, ${String(personal)} personal`,
    );
  }
}
