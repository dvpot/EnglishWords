# EnglishWords

English–Russian vocabulary learning as a Telegram Mini App.

## Development

GitHub is the source of truth. Telegram Serverless is the sole intended production hosting and execution platform. The redesign is in review; no deployment has been performed.

Proposed local toolchain: Node.js 26 LTS, npm, Vite 8.4, @tgcloud/cli 0.3.0. Exact registry versions and the lockfile must be verified in Task 001 before acceptance.

After Task 001 produces the lockfile: `npm ci`, `npm run check`, `npm run dev`. The build output is `dist/`.

- [Architecture](docs/ARCHITECTURE.md)
- [Data migration](docs/DATA_MIGRATION.md)
- [Roadmap](docs/ROADMAP.md)
- [Workflow](docs/WORKFLOW.md)
- [Task 001](codex/tasks/001-serverless-foundation.md)
- [Deployment](docs/TELEGRAM_SERVERLESS.md)

The target content source is `data/content/starter-v1.json` (150 original draft entries). The earlier `data/catalog.json` is a legacy migration fixture until Task 001 integrates the new catalog. See [content strategy](docs/content/CONTENT_STRATEGY.md), [illustration guide](docs/content/IMAGE_STYLE_GUIDE.md) and [content pipeline](docs/content/CONTENT_PIPELINE.md). Preserve stable sense IDs and validate all changes. No live credentials, account data or generated deployment artifacts belong in Git.
