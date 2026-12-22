# EnglishWords — правила для AI-агентов

## Язык

- С владельцем общаться по-русски. Авторские README, docs, задания, отчёты, Review, ADR и новые commit messages писать по-русски.
- Код, идентификаторы, API, команды, логи и машинные форматы сохранять на исходном техническом языке. Английские учебные примеры и оригинальные внешние SDK references не переводить.
- При переводе старых материалов сохранять исходный смысл, результаты, ссылки, SHA, критерии и ограничения.

## Работа в репозитории

- Перед изменениями читать README, `docs/WORKFLOW.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MIGRATION.md`, `docs/TELEGRAM_SERVERLESS.md` и активное задание.
- Источник истины — `dvpot/EnglishWords`, `main`. Реализацию вести в отдельной рабочей ветке и PR. Сверять актуальные branch, HEAD, Review и CI; не терять чужие изменения и не делать force-push.
- Тесты, скрипты и fixtures размещать вне `tgcloud/`. Runtime в `tgcloud/` использует только `sdk` и локальные `.js` modules. Не добавлять личные данные, секреты, generated release output или приватный код других проектов.
- Записывать лишь реально выполненные проверки. Команды Telegram Serverless, которые могут вызвать Bot API или коснуться реальной БД, не запускать без отдельного разрешения.

## Task 003 — завершён в локальном scope

- Task 001 и Task 002 завершены; PR #2 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. B14 post-import Review — ACCEPT 9/9, [comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814).
- Task 003 закрыт и объединён в `main` коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 утверждён. Сохранять revision/generation CAS, cleanup-only retry, browser/Telegram isolation и privacy notice.
- Без отдельного разрешения запрещены `tgcloud push`, удалённая `tgcloud migrate`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication.

## Task 004 — локальный scope завершён

Task 004 реализован в `task/004-learning-modes`, PR #4 объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. Review 004A R1–R4 и R14/R15 исправлены. Независимый B11 SHA-bound Review принят по 23/23 bindings ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)); record commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926` закреплён за reviewed HEAD `99dba5aa714364d5d52848f1faa89fe674db2535`. Существующий importer создал manifest и все шесть fast/slow production variants.

`npm run check` прошёл (184/184 tests, browser QA и validators); `npm run validate:release` подтвердил 150 static assets, 2 SVG и 6 SHA-bound WebP; локальная `npm run build:release` прошла. SHA production files и результаты описаны в [финальной контрольной точке](codex/reports/004-final-checkpoint.md). `scripts/content-validation.mjs` сохранён с B14 SHA без изменений. Физические Telegram WebView/device, privacy/account-switch, safe-area и native keyboard проверки вынесены в активный [Task 005](codex/tasks/005-staging-and-telegram-clients.md). Каталог 150 ID, SRS v1 и Task 003 security guarantees не менять. Внешние операции, Merge, Release, Deploy и публикация требуют отдельного разрешения.

## Актуальная контрольная точка Task 005

Task 004 закрыт в локальном scope, PR #4 merged: `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`; Review ACCEPT exact HEAD `7dac66bdc98e88026dade64ec01eeb070b697032`, comment 7942157783. Владелец разрешил активацию Task 005 только локально. Активная ветка `task/005b-staging-identity`; следующий этап — 005A, локальная подготовка, официальная документация SDK/CLI, staging/rollback/QA plan, полный check и PR. Никаких внешних команд, удалённых изменений, Merge, Deploy или публикации без отдельного разрешения.

Подробные статусы: [ROADMAP](docs/ROADMAP.md), [WORKFLOW](docs/WORKFLOW.md), [архитектура](docs/ARCHITECTURE.md), [Task 004](codex/tasks/004-learning-modes.md) и [Task 005](codex/tasks/005-staging-and-telegram-clients.md).

## Актуальная контрольная точка 005B

005A принят (PR #5 comment 7947839487) и объединён в main коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B активен только для локальной подготовки staging Bot/App; удалённые операции явно не разрешены владельцем. Ветка `task/005b-staging-identity`. Codex готовит fail-closed локальный preflight, проверку отсутствия TGCLOUD_TOKEN и изоляции CLI state, owner checklist и тесты. Два тестовых аккаунта обязательны для account-switch QA. URL после первого push не является предварительным условием подготовки. Реальные identity, login/fetch, BotFather, push/migrate/run и публикация требуют отдельных разрешений. Эта контрольная точка заменяет прежние статусы 005A.
