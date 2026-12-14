# Task 001 — Serverless foundation and migration verification
Status: active; assignee: Codex. Base: cebb699bf9d2b645022f5f413a09e6e8bf9ac53b. Work on redesign/serverless-foundation and update its draft PR.

## Goal
Complete the initial structural and catalog redesign already staged by ChatGPT. No live deployment or database migration.

## Required work
1. Synchronize GitHub and inspect draft diff. Verify current registry versions (`npm view @tgcloud/cli version engines`, `npm view vite version engines`, `npm view @tgcloud/create-bot version`); compare official Serverless changelog and scaffold docs. Use newest compatible stable versions, exact pins and npm lockfile. Node 26 LTS preferred; document any compatibility issue and justified alternative. Generate/update official SDK reference locally if applicable, without secrets. Verify CLI help/config syntax offline.
2. Review relocated frontend and catalog; compare against baseline words.json by ID, all 82 source fields, all 44 asset SHA/content hashes. Preserve both orange senses. Validate JSON Schema and semantic uniqueness, categories, visual kinds, all actual paths; report original 39 missing refs and their explicit resolutions. Do not add unverified content or change the legacy transcriptions.
3. Verify UI behavior (reveal, next, translation, English/Russian audio, text fallback, numbers, colors, fruit orange), keyboard accessibility, small screens, no-Telegram and Telegram mocks; fix regressions. Existing appearance is the baseline, not a request for a new UX. Confirm no immediate repeats for multiple entries. Validate race-safe image fallback.
4. Validate Vite output and tgcloud.jsonc. Check build reproducibility, exact static payload, no GitHub runtime dependency, no private data, no test files or node_modules under tgcloud/. Add GitHub Actions CI (npm ci, npm run check) with current supported pinned action versions/SHAs and Node version. No cloud auth in CI. If a browser QA runner is added, pin and document it. Confirm assets are preserved; no generated dist in Git.
5. Review minimal /start handler and SDK compatibility with CLI 0.3.x. No endpoint/schema for unapproved features. If existing app access is available, read-only inventory only after target identity is verified and explicitly record limitations. No push/migrate/run/pull/reset/webhook changes, no credential requests in chat. Never use other project credentials.
6. Save report codex/reports/001-serverless-foundation.md with exact command outputs summary, versions, CI result, diff, remaining risks, and deployment state. Update docs if discoveries differ. Make draft PR ready only after acceptance criteria; request ChatGPT review. Do not merge.

## Acceptance
- npm ci and npm run check succeed; CI green, lockfile present, clean working tree.
- Baseline 82/82 records and 44/44 asset blobs accounted for; schema/semantic tests pass, no unresolved visual paths, orange senses render correctly.
- Static build is served locally and browser QA recorded. Source/build/runtime layout conforms to Telegram docs.
- No production changes; missing credentials or unavailable live Telegram checks are explicit blockers for live release, not concealed.
- Report links to commit and PR; no secrets. No extra feature scope.
