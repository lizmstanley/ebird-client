# ebird-client

A TypeScript client for the eBird API. `README.md` has the commands and says what the client promises.

- `src/index.ts` is the public entry. Add to it only for an app that needs it.
- Code in `src/` runs in a browser, a Cloudflare Worker, Node, and React Native. Lint refuses the common names one of them lacks, not all of them.
- Never edit `dist/` by hand. Run `npm run compile` and commit it with the `src/` change. CI fails when it is out of date.
- Name no script `build`, `prepare`, `prepack`, `preinstall`, `install`, or `postinstall`. npm would download every dev tool here each time an app installs the package from git.
- The client saves nothing. No error, log, or test holds a real key, a real person's location, or a request address.
- `test/package.test.ts` packs the built package and uses it as an app would. Run `npm run compile` first.
- Record shapes come from `@lizmstanley/birding-schema`, and its cases run here.
- This repo is public. Name no private project in it.
