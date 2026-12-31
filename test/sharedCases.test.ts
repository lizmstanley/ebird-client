import hotspotCases from '@lizmstanley/birding-schema/cases/ebird-hotspot.json' with { type: 'json' };
import observationCases from '@lizmstanley/birding-schema/cases/ebird-observation.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isHotspot, isReport } from '../src/records.ts';

for (const { id, valid, payload } of hotspotCases.cases) {
  test(`shared hotspot case: ${id}`, () => {
    assert.equal(isHotspot(payload), valid);
  });
}

for (const { id, valid, payload } of observationCases.cases) {
  test(`shared observation case: ${id}`, () => {
    assert.equal(isReport(payload), valid);
  });
}
