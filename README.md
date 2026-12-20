# EnglishWords

Мини-приложение Telegram для изучения английских слов с русским переводом. В утверждённом каталоге 150 учебных единиц с проверенной en-US IPA и статическими WebP-иллюстрациями.

## Текущее состояние

Task 002 завершён и объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Все 150/150 карточек и иллюстраций приняты; итоговый B14 Review — ACCEPT 9/9 ([PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)).

Task 003 активирован владельцем на ветке `task/003-telegram-progress`; SRS v1 утверждён. Реализованы `/start` и `/help`, Mini App endpoints, SQLite прогресс и локальный browser-only прогресс. Клиент сохраняет исходное generation незавершённой очистки для safe retry после CLEANUP_PENDING, потери ответа и reload; подробности и ограничения вкладок описаны в [Task 003](codex/tasks/003-telegram-progress.md) и [privacy notice](docs/PRIVACY.md). PR #3 готовится к итоговому независимому Review. Реальные Telegram ID, приложение и база не подключались.

Остатки анимаций остаются отдельной работой: SVG `ew-0040`/`ew-0133` ещё не проигрываются в Mini App; B11 Animated WebP `fast/slow` не импортированы и требуют отдельной схемы, валидатора и runtime. Task 003 их не меняет.

## Разработка

Закреплённая среда: Node.js 26.15.0, npm 11.21.3, Vite 8.4.3, Ajv 8.20.0, `@tgcloud/cli` 0.3.0 и Playwright 1.66.0. Зависимости устанавливаются через `npm ci`; Chromium при необходимости — `npx playwright install chromium`.

- `npm run check` — полный набор тестов, контентных и runtime-проверок, сборочных и браузерных QA.
- `npm run dev` и `npm run build` работают с черновым приложением; результат `build` — `dist-draft/`.
- `npm run build:release` формирует и проверяет локальный `dist/`; команда не публикует приложение.
- `npm run validate:server-catalog` проверяет генерируемую проекцию 150 ID/категорий для Serverless по `starter-v1.json`.
- `npm run validate:tgcloud` проверяет расположение модулей и разрешённые SDK/relative imports.

`data/content/starter-v1.json` — единственный авторский каталог; `data/content/assets-v1.json` — manifest статических ресурсов. Серверная проекция генерируется из каталога и не поддерживается вручную. `data/catalog.json` — исторический fixture.

## Документы

- [Правила AI-агентов](AGENTS.md)
- [Порядок работы](docs/WORKFLOW.md)
- [План развития](docs/ROADMAP.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [Telegram Serverless](docs/TELEGRAM_SERVERLESS.md)
- [Уведомление о хранении прогресса](docs/PRIVACY.md)
- [Перенос данных](docs/DATA_MIGRATION.md)
- [Task 003 — Telegram Bot, Serverless API, SQLite и прогресс](codex/tasks/003-telegram-progress.md)
- [Итоговое закрытие Task 002](codex/reports/002-final-closure.md)
- [Итоговый B14 Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)
- [Атрибуция произношения](data/content/PRONUNCIATION_ATTRIBUTION.md)

Публикация, Release, Deploy, удалённые миграции БД и запуск `tgcloud run` требуют отдельного разрешения владельца. Без согласования эти действия не выполнять.


## Актуальная контрольная точка — Task 004

Task 003 закрыт в локальном scope, PR #3 merged (`77701e3a230bf45bde86fdf2e4ff5a85dfae844f`). Task 004 активирован владельцем, ветка `task/004-learning-modes`, спецификация `codex/tasks/004-learning-modes.md`. Учебные режимы и animation runtime входят в Task 004; Animated WebP import требует SHA-bound Review. Эта контрольная точка заменяет прежние статусы. Production privacy, account-switch и remote QA остаются gates; внешние действия требуют отдельного разрешения.
