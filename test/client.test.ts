import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import {
  EbirdCommercialUseError,
  EbirdInputError,
  EbirdKeyRejectedError,
  EbirdKeyUnsendableError,
  EbirdStatusError,
  EbirdTooManyRequestsError,
  EbirdUnreachableError,
  EbirdUnreadableAnswerError,
  createEbirdClient,
  isSendableEbirdKey,
  type EbirdArea,
  type EbirdCircle,
  type EbirdClient,
  type EbirdClientOptions,
} from '../src/index.ts';

const KEY = 'secretkey123';
const CIRCLE: EbirdCircle = { kind: 'circle', lat: 44.8299, lng: -93.2412, radiusKm: 12 };
const HENNEPIN: EbirdArea = { kind: 'region', region: 'US-MN-053' };
const WEEK = { backDays: 7 };
const REPORT = {
  speciesCode: 'bkcchi',
  comName: 'Black-capped Chickadee',
  sciName: 'Poecile atricapillus',
  locId: 'L1',
  locName: 'Example Marsh',
  obsDt: '2026-12-05 09:30',
  lat: 44.83,
  lng: -93.24,
  subId: 'S1',
  locationPrivate: false,
};

interface SentRequest {
  readonly url: URL;
  readonly init: RequestInit;
}

function clientAnswering(answer: () => Response | Promise<Response>, options: Partial<EbirdClientOptions> = {}) {
  const sent: SentRequest[] = [];
  const client = createEbirdClient({
    use: 'noncommercial',
    apiKey: KEY,
    fetch: async (input, init = {}) => {
      sent.push({ url: new URL(input as string), init });
      return answer();
    },
    ...options,
  });
  return { client, sent };
}

const answering = (body: unknown, status = 200) => clientAnswering(() => Response.json(body, { status }));

async function askedFor(ask: (client: EbirdClient) => Promise<unknown>) {
  const { client, sent } = answering([]);
  await ask(client);
  const [request] = sent;
  assert.ok(request);
  return { path: request.url.pathname, query: Object.fromEntries(request.url.searchParams) };
}

test('a commercial app gets no client', () => {
  // @ts-expect-error the type refuses it too
  assert.throws(() => createEbirdClient({ use: 'commercial', apiKey: KEY }), EbirdCommercialUseError);
  // @ts-expect-error there is no default
  assert.throws(() => createEbirdClient({ apiKey: KEY }), EbirdCommercialUseError);
});

test('the key goes in the header, trimmed, and never in the address', async () => {
  const { client, sent } = clientAnswering(() => Response.json([]), { apiKey: `  ${KEY}\n` });
  await client.hotspots(CIRCLE);
  assert.equal(new Headers(sent[0]?.init.headers).get('X-eBirdApiToken'), KEY);
  assert.ok(!sent[0]?.url.href.includes(KEY));
});

test('a key a header cannot carry is refused before any request', () => {
  for (const apiKey of ['', '  ', 'abc\u2019', 'ab\ncd', 'ab\0c']) {
    assert.equal(isSendableEbirdKey(apiKey), false);
    assert.throws(() => createEbirdClient({ use: 'noncommercial', apiKey }), EbirdKeyUnsendableError);
  }
  // A Worker secret that was never set is typed as a string and is not one.
  const unset = undefined as unknown as string;
  assert.throws(() => createEbirdClient({ use: 'noncommercial', apiKey: unset }), EbirdKeyUnsendableError);
  assert.equal(isSendableEbirdKey(' cl\u00e9 '), true);
});

test('hotspots are asked for by circle or region', async () => {
  assert.deepEqual(await askedFor((client) => client.hotspots(CIRCLE)), {
    path: '/v2/ref/hotspot/geo',
    query: { lat: '44.8299', lng: '-93.2412', dist: '12.00', fmt: 'json' },
  });
  assert.deepEqual(await askedFor((client) => client.hotspots({ kind: 'region', region: 'US-MN-053' })), {
    path: '/v2/ref/hotspot/US-MN-053',
    query: { fmt: 'json' },
  });
});

test('recent sightings ask eBird for hotspots only, so a yard report cannot hide a hotspot report', async () => {
  for (const [area, path] of [
    [CIRCLE, '/v2/data/obs/geo/recent'],
    [HENNEPIN, '/v2/data/obs/US-MN-053/recent'],
  ] as const) {
    const left = await askedFor((client) => client.recentSightings(area, WEEK));
    assert.equal(left.path, path);
    assert.equal(left.query.hotspot, 'true');
    assert.equal(left.query.back, '7');
    const kept = await askedFor((client) => client.recentSightings(area, { ...WEEK, personalLocations: 'keep' }));
    assert.equal(kept.query.hotspot, undefined);
  }
});

test('sightings of one species ask eBird for hotspots only, unless personal locations are kept', async () => {
  const left = await askedFor((client) => client.speciesSightings('bkcchi', CIRCLE, WEEK));
  assert.equal(left.path, '/v2/data/obs/geo/recent/bkcchi');
  assert.equal(left.query.hotspot, 'true');
  const kept = await askedFor((client) =>
    client.speciesSightings('bkcchi', CIRCLE, { ...WEEK, personalLocations: 'keep' }),
  );
  assert.equal(kept.query.hotspot, undefined);
});

test('named locations and one place are asked for by ID', async () => {
  const area: EbirdArea = { kind: 'locations', region: 'US-MN-139', locationIds: ['L1', 'L22'] };
  assert.deepEqual(await askedFor((client) => client.recentSightings(area, WEEK)), {
    path: '/v2/data/obs/US-MN-139/recent',
    query: { r: 'L1,L22', back: '7', fmt: 'json' },
  });
  assert.deepEqual(await askedFor((client) => client.sightingsAtPlace('L22', WEEK)), {
    path: '/v2/data/obs/L22/recent',
    query: { back: '7', fmt: 'json' },
  });
});

test('notable sightings include reports still waiting for review', async () => {
  assert.deepEqual(await askedFor((client) => client.notableSightings(HENNEPIN, WEEK)), {
    path: '/v2/data/obs/US-MN-053/recent/notable',
    query: { back: '7', detail: 'simple', includeProvisional: 'true', fmt: 'json' },
  });
});

test('every sighting list leaves out a location eBird does not call public', async () => {
  const { locationPrivate, ...unmarked } = REPORT;
  const { client } = answering([
    { ...REPORT, subId: 'public', locationPrivate },
    { ...REPORT, subId: 'personal', locationPrivate: true },
    { ...REPORT, subId: 'odd', locationPrivate: 'false' },
    { ...unmarked, subId: 'unmarked' },
  ]);
  for (const found of [
    await client.recentSightings(CIRCLE, WEEK),
    await client.notableSightings(CIRCLE, WEEK),
    await client.speciesSightings('bkcchi', CIRCLE, WEEK),
    await client.sightingsAtPlace('L1', WEEK),
  ]) {
    assert.deepEqual(
      found.map(({ subId }) => subId),
      ['public'],
    );
  }
  const kept = await client.recentSightings(CIRCLE, { ...WEEK, personalLocations: 'keep' });
  assert.deepEqual(
    kept.map(({ subId, isPersonalLocation }) => [subId, isPersonalLocation]),
    [
      ['public', false],
      ['personal', true],
      ['odd', true],
      ['unmarked', true],
    ],
  );
});

test('a value eBird does not take is refused by name before any request', async () => {
  const { client, sent } = answering([]);
  const recent = (area: EbirdArea) => client.recentSightings(area, WEEK);
  const cases: [string, () => Promise<unknown>][] = [
    ['lat', () => recent({ ...CIRCLE, lat: 91 })],
    ['lng', () => recent({ ...CIRCLE, lng: Number.NaN })],
    ['radiusKm', () => recent({ ...CIRCLE, radiusKm: 50.1 })],
    ['radiusKm', () => client.hotspots({ ...CIRCLE, radiusKm: 0 })],
    ['region', () => recent({ kind: 'region', region: '../ref' })],
    ['region', () => client.hotspots({ kind: 'region', region: 'us-mn' })],
    ['locationIds', () => recent({ kind: 'locations', region: 'US-MN', locationIds: [] })],
    ['locationIds', () => recent({ kind: 'locations', region: 'US-MN', locationIds: Array<string>(11).fill('L1') })],
    ['locationIds', () => client.sightingsAtPlace('L1/../L2', WEEK)],
    ['speciesCode', () => client.speciesSightings('notable?x=1', CIRCLE, WEEK)],
    ['backDays', () => client.recentSightings(CIRCLE, { backDays: 31 })],
    ['backDays', () => client.recentSightings(CIRCLE, { backDays: 1.5 })],
  ];
  for (const [field, ask] of cases) {
    await assert.rejects(ask, (err) => err instanceof EbirdInputError && err.field === field, field);
  }
  assert.equal(sent.length, 0);
});

test('each kind of failure has its own error', async () => {
  await assert.rejects(answering([], 403).client.hotspots(CIRCLE), EbirdKeyRejectedError);
  await assert.rejects(answering([], 429).client.hotspots(CIRCLE), EbirdTooManyRequestsError);
  await assert.rejects(
    answering([], 503).client.hotspots(CIRCLE),
    (err) => err instanceof EbirdStatusError && err.status === 503,
  );
  for (const answer of ['<html>', '{}', '[{"locId":"L1"}]']) {
    await assert.rejects(
      clientAnswering(() => new Response(answer)).client.hotspots(CIRCLE),
      EbirdUnreadableAnswerError,
      answer,
    );
  }
});

function clientStalling(status: number) {
  return createEbirdClient({
    use: 'noncommercial',
    apiKey: KEY,
    timeoutMs: 20,
    fetch: (_input, init) => {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('['));
          init?.signal?.addEventListener('abort', () => {
            controller.error(new Error('aborted'));
          });
        },
      });
      return Promise.resolve(new Response(body, { status }));
    },
  });
}

test('an answer that stalls partway counts as a timeout', async () => {
  await assert.rejects(
    clientStalling(200).hotspots(CIRCLE),
    (err) => err instanceof EbirdUnreachableError && err.reason === 'timeout',
  );
});

test('an error status counts even when its body stalls', async () => {
  await assert.rejects(clientStalling(403).hotspots(CIRCLE), EbirdKeyRejectedError);
  await assert.rejects(clientStalling(429).hotspots(CIRCLE), EbirdTooManyRequestsError);
  assert.equal(await clientStalling(403).checkKey(), 'rejected');
});

test('an unread answer is let go', async () => {
  const { client, sent } = answering([], 503);
  await assert.rejects(client.hotspots(CIRCLE), EbirdStatusError);
  assert.equal(sent[0]?.init.signal?.aborted, true);
});

test('the key never follows a redirect to another server', async () => {
  const keysSeen: unknown[] = [];
  const other = createServer((request, response) => {
    keysSeen.push(request.headers['x-ebirdapitoken']);
    response.end('[]');
  }).listen(0, '127.0.0.1');
  await once(other, 'listening');
  const redirecting = createServer((_request, response) => {
    response.writeHead(302, { location: `http://127.0.0.1:${String((other.address() as AddressInfo).port)}/` }).end();
  }).listen(0, '127.0.0.1');
  await once(redirecting, 'listening');
  const address = `http://127.0.0.1:${String((redirecting.address() as AddressInfo).port)}/`;
  try {
    const client = createEbirdClient({
      use: 'noncommercial',
      apiKey: KEY,
      fetch: (_input, init) => globalThis.fetch(address, init),
    });
    await assert.rejects(client.hotspots(CIRCLE), (err) => err instanceof EbirdStatusError && err.status === 302);
    assert.deepEqual(keysSeen, []);
  } finally {
    redirecting.close();
    other.close();
  }
});

test('one record it cannot read does not cost the rest', async () => {
  const odd = { ...REPORT, comName: undefined };
  const { client } = answering([odd, REPORT]);
  assert.deepEqual(
    (await client.recentSightings(CIRCLE, WEEK)).map(({ subId, comName }) => [subId, comName]),
    [['S1', 'Black-capped Chickadee']],
  );
});

test('no error holds the key, the point, or the answer', async () => {
  const leak = `${KEY} ${String(CIRCLE.lat)} ${String(CIRCLE.lng)} api.ebird.org`;
  const failing = [
    clientAnswering(() => Promise.reject(new TypeError(leak, { cause: leak }))),
    clientAnswering(() => new Response(leak)),
    clientAnswering(() => new Response(leak, { status: 403 })),
    clientAnswering(() => new Response(leak, { status: 429 })),
    clientAnswering(() => new Response(leak, { status: 500 })),
  ];
  for (const { client } of failing) {
    await assert.rejects(client.hotspots(CIRCLE), (err) => {
      assert.ok(err instanceof Error);
      const everything = [err.message, err.stack, JSON.stringify(err), String(err.cause)].join(' ');
      for (const secret of leak.split(' ')) assert.ok(!everything.includes(secret), secret);
      return true;
    });
  }
});

test('the key check tells a bad key from an eBird that did not answer', async () => {
  assert.equal(await answering([{ code: 'US-DE-001', name: 'Kent' }]).client.checkKey(), 'accepted');
  assert.equal(await answering([], 403).client.checkKey(), 'rejected');
  assert.equal(await answering([], 503).client.checkKey(), 'unchecked');
  assert.equal(await clientAnswering(() => Promise.reject(new TypeError('offline'))).client.checkKey(), 'unchecked');
});
