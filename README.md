# EnglishWords

English–Russian vocabulary learning as a Telegram Mini App.

## Development

GitHub is the source of truth. Telegram Serverless is the sole intended production hosting and execution platform. The redesign is in review; no deployment has been performed.

Pinned local toolchain: Node.js 26.15.0 LTS, Vite 8.4.3, Ajv 8.20.0, `@tgcloud/cli` 0.3.0, and Playwright 1.66.0 for browser QA. The lockfile pins transitive dependencies. The official `@tgcloud/create-bot` 0.1.1 scaffold was checked in a temporary directory; its CLI 0.3.0 SDK reference is saved at [docs/tgcloud-sdk.md](docs/tgcloud-sdk.md).

Run `npm ci`, `npx playwright install chromium`, `npm run check`, and `npm run dev`. The development catalog is intentionally marked as draft and shows a neutral placeholder for each planned illustration. `npm run build` writes a local QA build to `dist-draft/`, outside Telegram's configured deployment folder. `npm run build:release` clears stale `dist/`, validates into `.release-staging/`, checks the exact payload and publishes `dist/` only on success. It fails closed until editorial review, verified IPA, and all approved illustrations pass validation.

- [Architecture](docs/ARCHITECTURE.md)
- [Data migration](docs/DATA_MIGRATION.md)
- [Roadmap](docs/ROADMAP.md)
- [Workflow](docs/WORKFLOW.md)
- [Task 001](codex/tasks/001-serverless-foundation.md)
- [Deployment](docs/TELEGRAM_SERVERLESS.md)

The sole runtime content source is `data/content/starter-v1.json` (150 original draft entries) with `data/content/assets-v1.json`. The earlier `data/catalog.json` remains a historical migration fixture and is not imported by the app. The 44 legacy images remain recoverable from Git history and are removed from the new static payload. See [content strategy](docs/content/CONTENT_STRATEGY.md), [illustration guide](docs/content/IMAGE_STYLE_GUIDE.md) and [content pipeline](docs/content/CONTENT_PIPELINE.md). Preserve stable sense IDs and validate all changes. No live credentials, account data or generated deployment artifacts belong in Git.
