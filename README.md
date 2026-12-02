![SVG Fixer cover](docs/images/cover.png)

# SVG Fixer

Convert SVG strokes and shapes into a single filled path for icon fonts and other tools that require path outlines.

[![CI/Test](https://github.com/oslllo/svg-fixer/actions/workflows/ci.test.yml/badge.svg)](https://github.com/oslllo/svg-fixer/actions/workflows/ci.test.yml)
[![npm](https://img.shields.io/npm/v/oslllo-svg-fixer)](https://www.npmjs.com/package/oslllo-svg-fixer)
[![Coverage](https://img.shields.io/coveralls/github/oslllo/svg-fixer)](https://coveralls.io/github/oslllo/svg-fixer)

🎉 v3.0.0 is now 11x faster thanks to [@ericfennis](https://github.com/ericfennis). See [PR #89](https://github.com/oslllo/svg-fixer/pull/89).

![Stroke-to-fill conversion](docs/images/demo.gif)

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Files and directories](#files-and-directories)
- [SVG strings and Buffers](#svg-strings-and-buffers)
- [Options](#options)
- [Command line](#command-line)
- [How conversion works](#how-conversion-works)
- [Development](#development)
- [Changelog and license](#changelog-and-license)

## Installation

**Requires Node.js 22.12 or later.** CI tests Node.js 22 and 24 on Linux, macOS, and Windows.

```sh
npm install oslllo-svg-fixer
# Or:
yarn add oslllo-svg-fixer
```

This README describes the current source on `master`. Check the release's requirements when using an older package version.

## Quick start

```js
const fs = require("node:fs");
const SVGFixer = require("oslllo-svg-fixer");

async function main() {
  fs.mkdirSync("fixed", { recursive: true });
  await SVGFixer("icons", "fixed").fix();
  console.log("Saved fixed icons");
}

main().catch(console.error);
```

The following examples use the same `SVGFixer` import. Examples containing `await` belong inside an async function.

## Files and directories

`SVGFixer(source, destination, options?)` creates an instance, with or without `new`.

| Parameter | Meaning |
| --- | --- |
| `source` | Path to one `.svg` file or a directory containing `.svg` files |
| `destination` | Output directory; must already exist by default |
| `options` | Optional conversion settings described below |

Directory discovery processes lowercase `*.svg` files directly inside the source directory; it does not recurse into subdirectories. Output files keep their original basenames. Existing output files with the same names are overwritten, so choose a separate destination when retaining the originals.

```js
// One file; destination is still a directory.
const fixer = await SVGFixer("icons/example.svg", "fixed").fix();

// All SVGs immediately inside a directory.
await SVGFixer("icons", "fixed", { traceResolution: 1200 }).fix();
```

`.fix()` returns a Promise resolving to the fixer instance. With a callback, it returns the instance immediately and calls `callback(err, fixer)` when processing finishes:

```js
SVGFixer("icons", "fixed").fix((err, fixer) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log(`Saved ${fixer.source.length} icons`);
});
```

Constructor validation can throw synchronously, including when paths are invalid. Handle conversion failures through Promise rejections or callback errors.

## SVG strings and Buffers

`SVGFixer.fixString(svg, resolution = 600)` accepts SVG markup as a string or Buffer and returns a Promise resolving to fixed SVG markup. It does not read a file path, write files, or use a callback.

```js
const source = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="black" stroke-width="2"/></svg>';

const fixed = await SVGFixer.fixString(source);
const higherResolution = await SVGFixer.fixString(Buffer.from(source), 1200);
```

Invalid input types throw synchronously; rendering and tracing errors reject the returned Promise.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `showProgressBar` | `false` | Show progress while processing files |
| `throwIfDestinationDoesNotExist` | `true` | Throw when the output directory is missing |
| `traceResolution` | `600` | Width in pixels of the raster image used for tracing; height follows the original aspect ratio |

A larger trace resolution can improve detail at the cost of processing time and memory. Use a positive resolution. This value controls the intermediate image, not the final SVG's intended dimensions.

```js
await SVGFixer("icons", "fixed", {
  showProgressBar: true,
  throwIfDestinationDoesNotExist: false,
  traceResolution: 600,
}).fix();
```

With `throwIfDestinationDoesNotExist: false`, the destination directory is created if missing. Its parent directory must already exist; creation is not recursive.

## Command line

Use the locally installed binary:

```sh
npx oslllo-svg-fixer --source icons --destination fixed
npx oslllo-svg-fixer -s icons/example.svg -d fixed --trace-resolution 1200
npx oslllo-svg-fixer -s icons -d fixed --strict-destination=false --show-progress=false
npx oslllo-svg-fixer --help
```

Or install globally:

```sh
npm install --global oslllo-svg-fixer
oslllo-svg-fixer -s icons -d fixed
```

| Flag | Alias | Default | Meaning |
| --- | --- | --- | --- |
| `--source` | `-s` | Required | Source file or directory |
| `--destination` | `-d` | Required | Output directory |
| `--strict-destination` | `--sd` | `true` | Require the destination to exist |
| `--show-progress` | `--sp` | `true` | Show progress; enabled by default in the CLI |
| `--trace-resolution` | `--tr` | `600` | Intermediate raster width |
| `--help` | | | Show usage |
| `--version` | | | Show package version |

Pass source and destination as named flags. Exit code `0` means success; `1` means failure.

## How conversion works

SVG Fixer uses **SVG2** to render an enlarged SVG as a PNG, then **Potrace** to trace the image into one path containing the outlines. File conversions run through a Piscina worker pool. `fixString()` calls the conversion pipeline directly.

This is rasterization followed by tracing, so curves and fine details can change. The result is intended for monochrome icon outlines, rather than preserving multicolor artwork, text, filters, or SVG structure. The generated path uses `stroke="none"` and `fill-rule="evenodd"`.

The converter restores original root attributes and selected attributes from the first original path. It normalizes the root `viewBox` origin to `0 0`; do not assume every attribute or coordinate system is preserved exactly. Review the output for artwork with unusual fills, multiple colors, or offset view boxes.

The current package depends on the published `oslllo-svg2` and `oslllo-potrace` **v5** releases, even though their sibling repositories may contain newer changes. Editing a sibling checkout does not automatically change the installed dependencies used here.

## Development

CI runs on pull requests targeting `master`, pushes to `master`, and manual dispatch. Tests cover Node.js 22 and 24 on Linux, macOS, and Windows, plus Node.js 22.12.0 on Linux to verify the minimum supported version.

The dependency overrides select patched `glob` and `minimatch` versions for the test tooling. Keep these overrides until upstream dependencies adopt the patched versions.

```sh
npm ci
npm test
```

`npm test` runs the main tests, output checks, and ESLint with coverage collection. Main tests include file and string conversion, options, paths, callbacks, progress, and the CLI. Output tests compare rendering and inspect paths and attributes.

```sh
npm run test:all  # Main tests followed by output checks, without lint
npm run test:cli  # CLI tests only
npm run lint
npm run coverage # Generate LCOV after collecting coverage
```

### Releases

Releases run from `master` through Release Please. Conventional commits update the release PR; merging it creates the GitHub release and starts npm publishing. The workflow checks out that exact release tag, installs locked dependencies, runs tests on Node.js 24, checks package contents, and publishes with provenance.

Repository settings must allow GitHub Actions to create pull requests. If bot-created release PRs need to trigger CI, set the optional `RELEASE_PLEASE_TOKEN` secret; otherwise the workflow uses `GITHUB_TOKEN`. For npm trusted publishing, configure this package's trusted publisher as GitHub Actions with owner `oslllo`, repository `svg-fixer`, and workflow filename `cd.release.yml`, and allow direct `npm publish`. The workflow supports OIDC authentication without an npm token. The existing `NPM_AUTH_TOKEN` secret remains a fallback when trusted publishing is not configured; it must be a valid token with publish permission and the appropriate 2FA bypass setting for automation. Prefer trusted publishing for future releases.

If npm publishing fails after the GitHub release was created, run **CD/Release** manually from `master` and provide the existing release tag, such as `v6.0.0`. Only published, stable GitHub releases with matching package versions can be retried. Publishing an already published npm version will fail; this does not create or bump a version.

## Changelog and license

See [CHANGELOG.md](CHANGELOG.md) for release history and [LICENSE](LICENSE) for the MIT license of SVG Fixer. Its tracing dependency, `oslllo-potrace`, is licensed separately under GPL-2.0.

Created by [oslllo](https://github.com/oslllo). The project was built to prepare icons for tools such as IcoMoon, Fontello, and webfont. Conversion uses SVG2 and Potrace; worker processing uses Piscina.
