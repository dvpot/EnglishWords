# Task 001 independent review — changes required

Date: 2026-12-14
Reviewed PR: #1
Reviewed head: 5b4b000c551b2b75a2c076d4d0a08d5c5fa198c2
Reviewer: ChatGPT (GitHub source and CI metadata review; no independent local execution)

## Confirmed
PR open, non-draft, mergeable. Main remains at cebb699bf9d2b645022f5f413a09e6e8bf9ac53b. Four CI runs completed successfully, including run 49284484048 on reviewed head; its checks job and npm ci / browser install / npm run check steps succeeded. Codex reports 14/14 tests, reproducible draft build, offline CLI checks, 82/82 legacy records and 44/44 legacy image blobs preserved in history. GitHub-side comparison confirms new catalog and manifest blob SHAs unchanged from e914d2c, and no files under app/public; only tgcloud/handlers/message.js is deployable runtime code. Handler signature matches saved SDK reference. The initial foundation, lockfile, separate build directories, draft placeholders and scope limits are sound.

## Blocking findings

R001 — QA assumes the catalog never progresses (high).
- tests/catalog.test.mjs: the first test requires 150 draft entries, 150 null IPA and 150 planned assets. Other tests use the actual evolving catalog/manifest as the immutable all-draft baseline, require specific first-entry null IPA and planned status, and assume 149 planned after one fixture approval.
- scripts/browser-qa.mjs: random current card is assumed to have a planned image; zero image requests, placeholder, and no image element are asserted globally. Once Task 002 approves any asset, these checks fail deterministically or intermittently, even if the product is correct.
- Fix: separate immutable test fixtures from live content validation; make live assertions derive state from the current catalog; run deterministic browser scenarios for planned and approved real images, image success/failure and stale callback, keyboard and no-Telegram contexts. Tests must pass on all-draft, mixed and fully reviewed content without weakening release checks. CI should not require later content to remain draft.

R002 — header-only WebP validation accepts non-decodable files (high).
- scripts/content-validation.mjs inspectWebp returns dimensions on first VP8X/VP8/VP8L header without decoding pixels; it does not establish a complete static image. tests/catalog.test.mjs minimalWebpFixture is 26 bytes, only a RIFF/VP8L header plus zeros and no complete image stream; it is explicitly accepted as an approved asset. Valid SHA-256 cannot establish decodability.
- Fix: keep header checks if useful; verify actual image decoding with a pinned maintained decoder in development tooling (not runtime), enforce exactly one static frame and 512x512, reject truncated/fake headers, animated and corrupt files. Use a genuinely decodable fixture generated deterministically in test setup or checked in outside deployable public root, and a negative test for the existing 26-byte fixture. Add browser rendering verification for a genuine fixture. No production approvals or new production illustrations.

R003 — release gate does not fail closed against stale output (high).
- vite.config.js validation occurs in buildStart; previous dist/ may survive validation failure before Vite empties output. tgcloud.jsonc points directly to dist. Current QA tests validateContent and draft builds but do not run the release command in CI; Codex reports a manual failure from a clean state only.
- Fix: add explicit release-build orchestration that invalidates prior dist before validation, builds into an isolated temporary sibling or equivalent safe mechanism, validates exact expected output and publishes dist only after success. On any validation/build/output failure, no deployable dist remains. Guard cleanup to project-owned directories; do not touch live state. Document that a successful current release build plus reviewed preflight is required before tgcloud push. Regression test the actual command with pre-existing sentinel dist and a rejected catalog; verify nonzero exit and no dist, plus a positive fully reviewed synthetic fixture path without altering real data. Run in CI; ensure draft commands never publish dist. Preserve existing separated draft output.

## Follow-up improvements
R004 — stable ID contract: validator equates ID to array index and rejects any repeated Russian gloss within a part of speech. This is suitable as a frozen starter baseline check only, not a general sense-ID invariant. Distinct English senses can share a Russian gloss. Separate starter pack membership/count/order regression checks from universal uniqueness rules; preserve ID immutability without tying identity to order. Make the exact duplicate key include normalized lemma + POS + meaning (or explicit sense key). Test reordered and valid same-gloss/different-lemma records; document policy. No curriculum expansion in this task.

R005 — content evidence: do not mark editable draft entries reviewed based solely on nonempty source strings; Task 002 must provide per-entry source/QA evidence and actual image review. No need to conduct editorial or pronunciation review in Task 001.

## Decision
Changes requested. Task 001 is implemented but not accepted. Do not merge or deploy. Same branch and PR; remediate R001–R004 and retain R005 as Task 002 gate. Codex to record exact local commands, negative/positive test cases, CI run on final head, and remaining limitations. Task 002 not activated until this review passes. Live app ID/access and real-device checks remain deferred, not Task 001 blockers.
