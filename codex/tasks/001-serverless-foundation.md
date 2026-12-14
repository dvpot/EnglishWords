# Task 001 — Serverless foundation and migration verification
Status: complete; assignee: Codex. Base: cebb699bf9d2b645022f5f413a09e6e8bf9ac53b. Implemented on redesign/serverless-foundation; see [execution report](../reports/001-serverless-foundation.md) and PR #1.

## Goal
Complete the structural redesign and integrate the superseding 150-entry draft catalog staged by ChatGPT. Read docs/content/CONTENT_STRATEGY.md, IMAGE_STYLE_GUIDE.md and CONTENT_PIPELINE.md. Legacy 82/44 parity is historical only. No live deployment or database migration.

## Required work
1. Synchronize GitHub and inspect draft diff. Verify current registry versions (`npm view @tgcloud/cli version engines`, `npm view vite version engines`, `npm view @tgcloud/create-bot version`); compare official Serverless changelog and scaffold docs. Use newest compatible stable versions, exact pins and npm lockfile. Node 26 LTS preferred; document any compatibility issue and justified alternative. Generate/update official SDK reference locally if applicable, without secrets. Verify CLI help/config syntax offline.
2. Verify baseline 82/82 records and 44/44 asset blobs against pinned main commit, then integrate data/content/starter-v1.json as the sole authored runtime catalog. Validate schema v2 and asset manifest, unique stable IDs, 150 entries, category/POS counts, one-to-one visual mapping and no unresolved references in draft. Retain baseline in Git history (or non-deployed fixture); remove old images from deployable public root. Implement draft placeholders for planned assets, a release gate that rejects unreviewed content and missing/unapproved assets, and tests. Do not invent IPA, frequency ranks, CEFR levels or generate images in this task.
3. Preserve basic flashcard behavior; adapt to new lemma/meaning/example fields and null IPA, no immediate repeat, EN/RU TTS, keyboard and responsive support, browser and Telegram mocks, race-safe image fallback. No new quiz/SRS feature scope. Test with a representative temporary fixture, not a falsely approved production asset.
4. Validate Vite output and tgcloud.jsonc. Check build reproducibility, exact static payload, no GitHub runtime dependency, no private data, no test files or node_modules under tgcloud/. Add GitHub Actions CI (npm ci, npm run check) with current supported pinned action versions/SHAs and Node version. No cloud auth in CI. If a browser QA runner is added, pin and document it. Confirm legacy asset evidence is preserved in history but excluded from target payload; no generated dist in Git.
5. Review minimal /start handler and SDK compatibility with CLI 0.3.x. No endpoint/schema for unapproved features. If existing app access is available, read-only inventory only after target identity is verified and explicitly record limitations. No push/migrate/run/pull/reset/webhook changes, no credential requests in chat. Never use other project credentials.
6. Save report codex/reports/001-serverless-foundation.md with exact command outputs summary, versions, CI result, diff, remaining risks, and deployment state. Update docs if discoveries differ. Make draft PR ready only after acceptance criteria; request ChatGPT review. Do not merge.

## Acceptance
- npm ci and npm run check succeed; CI green, lockfile present, clean working tree.
- Baseline 82/82 and 44/44 evidence accounted for; 150/150 new draft entries and manifest rows validated; no broken draft asset requests; new content loads locally, no legacy assets in payload. Release build fails closed while content is draft. Missing 150 approved assets and IPA review are documented next-task gates, not Task 001 completion blockers.
- Static build is served locally and browser QA recorded. Source/build/runtime layout conforms to Telegram docs.
- No production changes; missing credentials or unavailable live Telegram checks are explicit blockers for live release, not concealed.
- Report links to commit and PR; no secrets. No extra feature scope.
