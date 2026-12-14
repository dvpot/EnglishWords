# Architecture — proposed foundation, 2026-12-14

## Decision
Telegram Mini App static hosting and Telegram Serverless are the target. GitHub is version control and CI only. No external hosting, VPS, external DB, or duplicate API. This is a small modular application, not a microservice system.

- Browser: native ES modules, HTML/CSS, Vite static build; no UI framework at this stage. Telegram's official WebApp script, feature detection and browser fallback. Keep learning logic independent from DOM and platform.
- Server: `tgcloud/handlers`, `endpoints`, `lib`, `tasks`, `schema.js` as needed. Runtime is isolated V8; only sdk imports and project JS modules are available. Node/npm are development tools only. No runtime node_modules.
- Data: single target versioned catalog in `data/content/starter-v1.json` with asset manifest and JSON Schema. The migrated `data/catalog.json` is a legacy fixture, not the target content. Client bundles the reviewed projection; draft builds use explicit placeholders. If later needed for server-side grading, generate a JS projection into tgcloud/lib at build time; test parity. Never hand-maintain two catalogs. Approved WebP images in app/public/assets/vocabulary; no app data from GitHub at runtime.
- Persistence (next phase): SQLite for per-account per-sense learning state, preferences/current session and due reviews. Design stable IDs, unique account+entry key, bounded counters, optimistic revision and idempotent writes. Use verified ctx.initData.user.id; never accept account ID from input. No names, contact info, raw initData, answer history or unnecessary analytics. Implement account reset/deletion before public release. Use browser-only local progress when Telegram is unavailable, with explicit boundary.
- New SDK features (2026-12-08): tasks and cron schedules may serve opt-in reminders; tasks are at-most-once, can run late, have no cancel ID and do not auto-retry. Keep due jobs in SQLite and use idempotent processing if implemented. Persistent KV has atomic single-key operations and 64 KB JSON per value; cache may evict. Neither replaces queryable progress tables. Defer both until a real requirement.
- Security: no client authority for identity or scores, validate inputs, cap payloads and writes; no secrets in browser, repo, logs or reports. No private reference-project code in this public repository. No ad/analytics SDK.
- TTS: preserve local Web Speech API, evaluate matching language/voice availability and graceful fallback; no new external speech service.
- Versioning: package SemVer, source SHA, catalog schema/version and actual deployed revision are distinct. CI must test build and payload; no automatic production push.

Official sources (checked 2026-12-14):
- https://core.telegram.org/bots/serverless/
- https://core.telegram.org/bots/webapps
- https://nodejs.org/en/blog/release
- https://vite.dev/releases
- https://main.vite.dev/blog/announcing-vite8-4

Proposed Node 26.15.0 LTS / Vite 8.4 / CLI 0.3.0. Registry patch versions and compatibility require local confirmation. Phase 1 integrates the new draft content while preserving basic flashcard behavior; learning modes, SRS and reminders need later product decisions.
