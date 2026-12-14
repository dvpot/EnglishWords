# Task 001 execution report — serverless foundation

Date: 2026-12-14
Branch: `redesign/serverless-foundation`
Base: `cebb699bf9d2b645022f5f413a09e6e8bf9ac53b`
Implementation commit: `f27b9161c9e968e4de9a524d99d336b28b7f0c5d`
Pull request: [#1](https://github.com/dvpot/EnglishWords/pull/1)

## Result

Task 001 is complete. The app now reads the 150-entry `starter-v1` catalog and its 150-row asset manifest. The legacy 82-entry catalog remains as a historical fixture and its 44 original image blobs remain in the pinned Git history; the legacy JPEGs are absent from the new static payload. Planned assets display a neutral placeholder and are not requested from the browser.

Catalog and asset validation enforce the schemas, stable IDs, category and part-of-speech counts, unique meanings, safe paths, one-to-one asset mapping, file format/dimensions/size/checksum, and review provenance. All 150 entries are still drafts with null IPA; all 150 manifest rows are planned. The release gate rejects those states and requires reviewed content plus approved, present assets. The draft build writes to `dist-draft/`; only a successful release build can write to Telegram's configured `dist/` directory.

## Toolchain and platform compatibility

- Node.js 26.15.0 LTS; npm 11.21.3
- Vite 8.4.3; Ajv 8.20.0; `@tgcloud/cli` 0.3.0; Playwright 1.66.0
- Official `@tgcloud/create-bot` scaffold 0.1.1 inspected; SDK reference saved in `docs/tgcloud-sdk.md`.
- Exact direct dependency pins and npm lockfile are committed. CI pins checkout and setup-node by verified action commit SHA and uses Node from `.nvmrc`.
- `tgcloud.jsonc` points static hosting at `dist`; the `/start` handler uses only the documented SDK module. Offline CLI help/config checks succeeded. The CLI reports that this checkout is not linked to an app and has no snapshot.

## Verification

- `npm ci` — succeeded with the committed lockfile; zero reported vulnerabilities.
- `npm test` — 14/14 tests passed.
- `npm run check` — passed: tests, draft content/asset validation, baseline verification, reproducible payload check, and Playwright browser QA.
- Draft validation — 150 catalog entries and 150 asset rows; all are correctly draft/planned, with no invented IPA.
- Baseline verification — 82/82 content records and 44/44 original image blobs accounted for against the pinned base.
- Draft build — `npm run build` produced three static files under `dist-draft/`. Two builds matched, including SHA-256 `dc7f4744b2576afae970b00dfda00b5b61699e13d3e7e9b05b23b503b0ba1ee2` for the checked payload files.
- Browser QA — speech and Telegram mocks, content reveal, English/Russian speech selection, no immediate repeat, no planned-image requests, and 390px mobile viewport passed.
- Release gate — `npm run build:release` exited non-zero as expected because editorial review/IPA and approved image files are absent. It did not produce `dist/`.
- Offline platform checks — `npx tgcloud --help` and `npx tgcloud status` succeeded; no app link or remote snapshot was present.
- GitHub Actions — [CI run #2](https://github.com/dvpot/EnglishWords/actions/runs/49283816491) completed successfully for the implementation commit.
- `git diff --check` — passed.

## Remaining gates and deployment state

Task 002 must supply verified IPA and complete editorial review evidence for each entry, produce and approve the 150 new illustrations, and check in matching manifest metadata. Until those gates pass, production release builds stay blocked. No illustration generation, learning-mode expansion, credentials, live Telegram inventory, deployment, or merge occurred. No Telegram Serverless app identity was linked, so live platform validation was unavailable and no live change was made.

The implementation is ready for review on PR #1. Next scoped work is Task 002 after review. A pre-existing untracked local `.codex/` directory was left untouched and is not included in the PR.
