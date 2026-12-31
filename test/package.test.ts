import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const ROOT = path.resolve(import.meta.dirname, '..');
const USE_IT = `import { createEbirdClient, type EbirdSighting } from '@lizmstanley/ebird-client';
const client = createEbirdClient({ use: 'noncommercial', apiKey: 'key' });
export const names = async (): Promise<string[]> =>
  (await client.sightingsAtPlace('L1', { backDays: 7 })).map((sighting: EbirdSighting) => sighting.comName);
// @ts-expect-error a type file that did not load would allow this
createEbirdClient({ use: 'commercial', apiKey: 'key' });
`;

let app: string;

before(() => {
  app = mkdtempSync(path.join(tmpdir(), 'ebird-client-app-'));
  const scope = path.join(app, 'node_modules/@lizmstanley');
  const installed = path.join(scope, 'ebird-client');
  mkdirSync(installed, { recursive: true });
  const pack = ['pack', '--ignore-scripts', '--json', '--pack-destination', app];
  const [packed] = JSON.parse(execFileSync('npm', pack, { cwd: ROOT, encoding: 'utf8' })) as { filename: string }[];
  assert.ok(packed);
  execFileSync('tar', ['-xzf', packed.filename, '-C', installed, '--strip-components=1'], { cwd: app });
  symlinkSync(path.join(ROOT, 'node_modules/@lizmstanley/birding-schema'), path.join(scope, 'birding-schema'));
  writeFileSync(path.join(app, 'package.json'), '{ "type": "module" }');
  writeFileSync(path.join(app, 'app.ts'), USE_IT);
});

after(() => {
  rmSync(app, { recursive: true });
});

test('plain Node loads the installed package', () => {
  const code = `import { EBIRD_CREDIT } from '@lizmstanley/ebird-client'; console.log(EBIRD_CREDIT.url);`;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: app, encoding: 'utf8' });
  assert.equal(output.trim(), 'https://ebird.org');
});

for (const [module, moduleResolution] of [
  ['nodenext', 'nodenext'],
  ['esnext', 'bundler'],
] as const) {
  test(`an app with ${moduleResolution} resolution gets the types`, () => {
    const options = ['--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022'];
    const tsc = path.join(ROOT, 'node_modules/typescript/bin/tsc');
    const args = [tsc, ...options, '--module', module, '--moduleResolution', moduleResolution, 'app.ts'];
    execFileSync(process.execPath, args, { cwd: app, encoding: 'utf8' });
  });
}

test('a bundle for no particular platform holds only this package', async () => {
  const bundle = await build({
    stdin: { contents: `export * from '@lizmstanley/ebird-client';`, resolveDir: app },
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    metafile: true,
    write: false,
  });
  const inputs = Object.keys(bundle.metafile.inputs).filter((input) => input !== '<stdin>');
  assert.ok(inputs.length > 0);
  assert.ok(
    inputs.every((input) => input.includes('ebird-client/dist/')),
    inputs.join(),
  );
});
