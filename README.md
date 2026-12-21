# EnglishWords

Мини-приложение Telegram для изучения английских слов с русским переводом. В утверждённом каталоге 150 учебных единиц с проверенной en-US IPA и статическими WebP-иллюстрациями.

## Текущее состояние

Task 002 завершён и объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Все 150/150 карточек и иллюстраций приняты; итоговый B14 Review — ACCEPT 9/9 ([PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)).

Task 003 закрыт в локальном scope и объединён в `main` коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 и гарантии Task 003 сохранены. `/start`, `/help`, Mini App endpoints, SQLite и browser-only прогресс не менялись в Task 004A. Реальные Telegram ID, приложение и база не подключались.

Task 004 активен в PR #4, ветке `task/004-learning-modes`. 004A Review R1–R4 исправлен: полный ответ раскрывается после quiz selection, summary защищена от устаревших запросов, аудирование использует только локальный en-US voice и учитывает async errors/lifecycle, а фактический каталог проверяется по всем 3,359 same-POS pairs. Девять неоднозначных пар исключены; `up`/ew-0149 и `down`/ew-0150 используют fallback с раскрытием в обоих направлениях.

004B добавляет poster-first SVG Runtime для clock/ew-0040 и three/ew-0133: SHA allowlist, 400 ms после decode, one-shot, Stop/Replay, reduced motion, lifecycle без autoresume и fail-closed markup validation. В [отчёте 004B](codex/reports/004b-svg-runtime-checkpoint.md) есть движущиеся [clock preview](assets/animation-pilot/002c-b/v1/preview/gifs/clock.gif) и [three preview](assets/animation-pilot/002c-b/v1/preview/gifs/three.gif).

Для 004C подготовлены отдельные Animated WebP production schema, SHA Review schema, validator и importer. B11 fast/slow и шесть вариантов остаются вне production; importer требует отдельный SHA-bound ACCEPT Review. 004D mobile-first QA ещё впереди. SRS v1, 150 карточек, 150 статических ресурсов и гарантии Task 003 сохранены; реальные Telegram QA и публикация не выполнялись.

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
- [Task 004 — учебные режимы и анимации](codex/tasks/004-learning-modes.md)
- [Контрольная точка 004A](codex/reports/004a-learning-modes-checkpoint.md)
- [Технический план 004B/004C](codex/tasks/004b-004c-animation-plan.md)
- [SHA Review schema 004C](codex/tasks/004c-b11-sha-review.schema.json)
- [Animated WebP production schema](data/content/animated-webp-v1.schema.json)
- [Контрольная точка 004B](codex/reports/004b-svg-runtime-checkpoint.md)
- [Итоговое закрытие Task 002](codex/reports/002-final-closure.md)
- [Итоговый B14 Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)
- [Атрибуция произношения](data/content/PRONUNCIATION_ATTRIBUTION.md)

Публикация, Release, Deploy, удалённые миграции БД и запуск `tgcloud run` требуют отдельного разрешения владельца. Без согласования эти действия не выполнять.
