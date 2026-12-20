# EnglishWords

Мини-приложение Telegram для изучения английской лексики с русским переводом.

## Разработка

GitHub — источник истины. Telegram Serverless — единственная целевая платформа размещения и исполнения. Task 001 принят, публикация ещё не выполнялась. Task 002 посвящён учебному контенту.

Зафиксированное окружение: Node.js 26.15.0 LTS, npm 11.21.3, Vite 8.4.3, Ajv 8.20.0, `@tgcloud/cli` 0.3.0, Playwright 1.66.0. Транзитивные зависимости зафиксированы в lockfile. Официальный scaffold `@tgcloud/create-bot` 0.1.1 проверен отдельно; оригинальный справочник SDK — [docs/tgcloud-sdk.md](docs/tgcloud-sdk.md).

Выполнить `npm ci`, `npx playwright install chromium`, `npm run check`, `npm run dev`. Черновой словарь отображает нейтральные заглушки вместо неподготовленных иллюстраций. `npm run build` формирует `dist-draft/`, вне Telegram payload. Только `npm run build:release` формирует `dist/`: удаляет устаревшую сборку, проверяет контент, IPA, иллюстрации, собирает во временный каталог и публикует локально после проверки состава. При ошибке deployable output отсутствует. Прямой production build Vite не использовать.

- [Правила агентов](AGENTS.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [История миграции](docs/DATA_MIGRATION.md)
- [План развития](docs/ROADMAP.md)
- [Порядок работы](docs/WORKFLOW.md)
- [Task 001](codex/tasks/001-serverless-foundation.md)
- [Активный Task 002](codex/tasks/002-content-production.md)
- [Итоговый отчёт производства 150 иллюстраций](codex/reports/002-content-production-final.md)
- [Пакет независимого итогового Review B14](codex/reviews/002b-b14-import-review.md)
- [Решение владельца по анимациям](docs/content/ANIMATION_OWNER_DECISION.md)
- [Выполненный Task 002C-B](codex/tasks/002c-b-approved-asset-supplements.md)
- [Отчёт и post-import Review B10](codex/reports/002b-b10.md)
- [Задание B12 colors](codex/tasks/002b-b12-colors.md)
- [Галерея и SHA-bound решение B12](docs/content/B12_REVIEW.md)
- [Отчёт кандидатного этапа B12](codex/reports/002b-b12.md)
- [Brief B12](docs/content/B12_COLORS.md)
- [Telegram Serverless](docs/TELEGRAM_SERVERLESS.md)
- [Стратегия контента](docs/content/CONTENT_STRATEGY.md)
- [Стиль иллюстраций](docs/content/IMAGE_STYLE_GUIDE.md)
- [Пайплайн контента](docs/content/CONTENT_PIPELINE.md)
- [Пилотные промпты для 8 эталонов](docs/content/REFERENCE_PROMPTS.md)
- [Атрибуция и источники IPA](data/content/PRONUNCIATION_ATTRIBUTION.md)

Единственный исходный словарь приложения — `data/content/starter-v1.json` (150 оригинальных черновых единиц), манифест — `data/content/assets-v1.json`. `data/catalog.json` — исторический fixture, не импортируется приложением. 44 старых изображения доступны из Git history и исключены из нового payload. Идентификаторы учебных единиц постоянны. Не хранить секреты, данные пользователей и генерируемую сборку в Git.

Авторская документация и общение с владельцем — на русском языке. Оригиналы сторонних справочников, технические идентификаторы и английский учебный материал сохраняются без перевода.
