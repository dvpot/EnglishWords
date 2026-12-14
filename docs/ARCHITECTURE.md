# Architecture — proposed foundation, 2026-12-14

## Decision
Telegram Mini App static hosting and Telegram Serverless are the target. GitHub is version control and CI only. No external hosting, VPS, external DB, or duplicate API. This is a small modular application, not a microservice system.

- Browser: native ES modules, HTML/CSS, Vite static build; no UI framework at this stage. Telegram's official WebApp script, feature detection and browser fallback. Keep learning logic independent from DOM and platform. Draft builds use an explicit status banner and neutral illustration placeholders; no placeholder is treated as an approved asset.
- Server: `tgcloud/handlers`, `endpoints`, `lib`, `tasks`, `schema.js` as needed. Runtime is isolated V8; only sdk imports and project JS modules are available. Node/npm are development tools only. No runtime node_modules.
- Data: single target versioned catalog in `data/content/starter-v1.json` with asset manifest and JSON Schema. The migrated `data/catalog.json` is a legacy fixture, not the target content. General validation treats IDs as unique stable identities independent of array order; a separate starter-pack baseline test protects membership, order and counts. Client bundles the catalog and approved asset paths; draft builds use explicit placeholders. Approved WebP images in `app/public/assets/vocabulary` must pass container checks and pinned Playwright Chromium pixel decoding. If later needed for server-side grading, generate a JS projection into tgcloud/lib at build time; test parity. Never hand-maintain two catalogs. No app data from GitHub at runtime.
- Persistence (next phase): SQLite for per-account per-sense learning state, preferences/current session and due reviews. Design stable IDs, unique account+entry key, bounded counters, optimistic revision and idempotent writes. Use verified ctx.initData.user.id; never accept account ID from input. No names, contact info, raw initData, answer history or unnecessary analytics. Implement account reset/deletion before public release. Use browser-only local progress when Telegram is unavailable, with explicit boundary.
- New SDK features (2026-12-08): tasks and cron schedules may serve opt-in reminders; tasks are at-most-once, can run late, have no cancel ID and do not auto-retry. Keep due jobs in SQLite and use idempotent processing if implemented. Persistent KV has atomic single-key operations and 64 KB JSON per value; cache may evict. Neither replaces queryable progress tables. Defer both until a real requirement.
- Security: no client authority for identity or scores, validate inputs, cap payloads and writes; no secrets in browser, repo, logs or reports. No private reference-project code in this public repository. No ad/analytics SDK.
- TTS: preserve local Web Speech API, evaluate matching language/voice availability and graceful fallback; no new external speech service.
- Versioning: package SemVer, source SHA, catalog schema/version and actual deployed revision are distinct. CI validates the catalog, asset manifest, pinned Git baseline, config schema, deterministic static payload, evolving content-state fixtures, stale-release-output handling, real WebP decoding, and browser behavior. `npm run build:release` removes stale `dist/`, builds in `.release-staging/`, validates the exact static payload, then publishes `dist/` by rename; failure leaves no deployable directory. There is no automatic production push.

## Verified development toolchain (2026-12-14)

Node.js 26.15.0 LTS and its bundled npm 11.21.3 are pinned in `.nvmrc` and `package.json`. Exact registry versions are Vite 8.4.3 (Node `^20.19.0 || >=22.12.0`), `@tgcloud/cli` 0.3.0 (Node `>=18.0.0`), `@tgcloud/create-bot` 0.1.1 (Node `>=18.0.0`) and Ajv 8.20.0. Playwright 1.66.0 is pinned for Chromium browser QA. All runtime imports in `tgcloud/` use only Telegram's `sdk`; Vite, Ajv and Playwright are development dependencies.

Official sources (checked 2026-12-14):
- https://core.telegram.org/bots/serverless/
- https://core.telegram.org/bots/webapps
- https://nodejs.org/en/blog/release
- https://vite.dev/releases
- https://main.vite.dev/blog/announcing-vite8-4

The `tgcloud.jsonc` `static.source` is `dist`, as required by the official Serverless Mini App hosting config. The CLI's local schema validates this config. Phase 1 integrates the new draft content while preserving basic flashcard behavior; learning modes, SRS and reminders need later product decisions.
