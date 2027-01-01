# ebird-client

A TypeScript client for the [eBird API](https://documenter.getpostman.com/view/664302/S1ENwy59). It asks for hotspots and sightings, checks the answers, and returns typed records. It runs in a browser, a Cloudflare Worker, and Node, and is written to run in React Native too.

For non-commercial use. Not affiliated with or endorsed by eBird or the Cornell Lab of Ornithology.

## Use it

Install a release from GitHub. It is not on npm. npm 12 and later block packages from GitHub, so first put `allow-git=all` in your app's `.npmrc`. `all` is needed because this package gets its record types from GitHub too.

```sh
npm install github:lizmstanley/ebird-client#v0.1.1
```

```ts
import { createEbirdClient, EBIRD_CREDIT } from '@lizmstanley/ebird-client';

const ebird = createEbirdClient({ use: 'noncommercial', apiKey });
const sightings = await ebird.recentSightings(
  { kind: 'circle', lat: 44.83, lng: -93.2412, radiusKm: 12 },
  { backDays: 7 },
);
```

You need [an eBird API key](https://ebird.org/api/keygen).

| Method | Returns |
|---|---|
| `hotspots(area)` | Hotspots in a circle or a region |
| `recentSightings(area, options)` | The newest report of each species |
| `notableSightings(area, options)` | Every report eBird marks as rare for the place or season, those still waiting for review included |
| `speciesSightings(code, circle, options)` | The newest report of one species at each place |
| `sightingsAtPlace(locationId, options)` | The newest report of each species at one place |
| `checkKey()` | `accepted`, `rejected`, or `unchecked` when eBird could not say |

An area is a circle of up to 50 km, a region code such as `US-MN-053`, or, for recent and notable sightings, up to 10 named locations. `backDays` is 1 to 30.

## What it does for you

- **Personal locations are left out,** since one can be someone's home. Pass `personalLocations: 'keep'` to get them, each marked `isPersonalLocation`.
- **Hotspot reports are not lost.** eBird sends only the newest report of each species, so a report from a yard can hide one from a hotspot. The client asks eBird for hotspot reports only, instead of dropping the rest afterward. With named locations it asks for the places you named.
- **Each failure has its own error type:** key rejected, too many requests, not reachable, another status, or an answer it cannot read. No error holds the key, a location, or the request address.
- **One odd record does not cost the rest.** A record it cannot read is skipped. When it can read none, that is an error.
- **Redirects are not followed,** so a request cannot carry your key to another server. React Native's built-in `fetch` ignores that setting and follows them. Expo's `fetch`, the default since SDK 56, obeys it.
- **Nothing is saved.** Your app keeps the key and any copies of the data.

## eBird's terms

- eBird is for non-commercial use, even when users enter their own keys. See the [API terms](https://www.birds.cornell.edu/home/ebird-api-terms-of-use/). The client asks for `use: 'noncommercial'` and refuses anything else. That guards against mistakes. It does not make an app comply.
- Credit eBird wherever its data shows. `EBIRD_CREDIT` has the text and link.
- The data also falls under the [eBird Data Access Terms of Use](https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/).
- Do not share your key.

## Work on it

You need the Node version in `.nvmrc`.

```sh
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run compile
npm test
```

`dist/` is committed, because npm skips the build step of a package installed from git. Commit it with each change to `src/`. `npm test` checks the built package too, so compile first. The tests use made-up answers. To ask eBird itself, put your key in `EBIRD_API_KEY` and run `npm run live`. It prints whether eBird took the key, and counts.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md)
