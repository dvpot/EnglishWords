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

Task 004 закрыт и PR #4 merged в `main` коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. Task 005A принят ([PR #5 comment 7947839487](https://github.com/dvpot/EnglishWords/pull/5#issuecomment-7947839487)) и merged в `main` коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. Task 005B preflight сверяет CLI state и expected App ID, останавливается сразу при наличии `TGCLOUD_TOKEN`, проверяет изоляцию credentials, закреплённые Node/npm, чистый worktree, указанный полный reviewed HEAD и release payload. Проверка не привязана к временной ветке разработки; тесты синтетические.

Владелец разрешил необходимые GitHub fetch/push и создание PR для этой работы. Внешние Telegram/Serverless действия остаются запрещены: BotFather configuration, `tgcloud login/fetch/push/migrate/run`, webhook changes, Merge, Deploy и публикация. Реальные credentials и Bot/App identity в 005B не добавлять. Два test accounts обязательны перед будущим account-switch QA; Main Mini App URL после разрешённого staging push не нужен для локального 005B.

Подробные статусы: [ROADMAP](docs/ROADMAP.md), [WORKFLOW](docs/WORKFLOW.md), [архитектура](docs/ARCHITECTURE.md), [Task 004](codex/tasks/004-learning-modes.md) и [Task 005](codex/tasks/005-staging-and-telegram-clients.md).

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Отдельный staging worktree на этом commit подготовлен; `npm ci`, `npm run check`, `npm run validate:release` и `npm run build:release` прошли под Node.js 26.15.1/npm 11.21.3. Подробности и SHA payload: [отчёт 005B](codex/reports/005b-staging-worktree.md). CLI state, credentials и App ID отсутствуют, поэтому настоящий identity preflight пока BLOCKED. Владелец должен приватно подтвердить App ID и изоляцию staging от production; перед account-switch нужны два test accounts. Login/fetch/push/migrate/run, BotFather configuration, webhook, Deploy, publication и Merge не разрешены.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Владелец подтвердил отсутствие действующих пользователей у выбранного staging bot. Ветка — `task/005b-staging-connect`; source worktree остаётся на точном HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`. Владелец приватно подтвердил expected App ID; staging preflight прошёл. `tgcloud fetch/status/diff` показали revision 0, 0 remote modules, пустые schedules, webhook in sync, отсутствие remote schema declaration и Mini App Files; в локальном проекте ожидают отдельного push 13 modules и 162 static files. Подробный санитизированный отчёт: [005B staging connect](codex/reports/005b-staging-connect.md). SQLite rows не проверялись. Push, migrate, run, Deploy, webhook changes, BotFather configuration, Merge и публикация запрещены. Для будущего account-switch QA обязательны два test accounts.

## Актуальная контрольная точка — 005C первый staging push

005B принят (PR #8 comment 7963705178, exact HEAD 1b04d4ac8029b08bfd4977d253421c715a82614f), объединён в main коммитом `66edfafa9f568de70e7d58215806c89c27685f01`. Первый staging push выполнен один раз обычной командой без force. Post-push snapshot: revision 1, 13 modules, 162 static files up to date, diff clean, webhook in sync. Санитизированный результат и SQLite migration plan: [отчёт 005C](codex/reports/005c-first-staging-push.md). URL сообщён владельцу отдельно и не хранится в Git. Migrate, run, BotFather configuration, webhook changes, Deploy, Merge и production publication запрещены; SQLite records не проверялись.

## Актуальная контрольная точка 005C — SQLite migration

PR #9 первого staging push merged в `main` коммитом `b3633d3c4dc1562cb9f0c65398bab60bb0fa4afc`. Повторный staging preflight, fetch/status/diff подтвердили identity, revision 1, 13 modules, 162 static files up to date, clean diff и webhook in sync. Metadata-only pre-check показал пустую SQLite application schema. После dry-run ровно двух ожидаемых create_table changes migration применила только их один раз. Metadata-only post-check подтвердил обе таблицы, PK/UNIQUE, все 12 CHECK и `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)`; schema sync PASS. `tgcloud run` использовался только для read-only SQLite metadata под ограниченным разрешением comment 7984571999. Повторный `tgcloud push`, BotFather configuration, webhook changes, Merge, Deploy и production publication запрещены. Санитизированный результат — [отчёт 005C](codex/reports/005c-sqlite-migration.md).

## Актуальная контрольная точка — 005C Main Mini App

SQLite migration принята (PR #10 Review 7987009651), merge `f08293afc0f91e88d84b02607558d5b4ed027554`. Активна `task/005c-main-mini-app`. Владелец разрешил подготовку и настройку Main Mini App существующего staging bot. Codex повторяет разрешённые preflight/fetch/status/diff и migration dry-run: revision 1, 13 modules, 162 files, clean diff, webhook/schema in sync; подтверждает фактический HTTPS Mini App URL приватно владельцу, сверяет официальную инструкцию BotFather и готовит короткий checklist. Владелец самостоятельно настраивает Main Mini App с проверенным URL; не публиковать в каталогах, не рекламировать, не менять webhook, не выполнять push/migrate/run. Main Mini App configuration делает точку входа доступной пользователям, знающим bot username; это не приватный access control. Если требуется строгая изоляция, остановиться до настройки и согласовать её. После настройки владелец подтверждает результат без credentials; первый запуск только как согласованный staging smoke test, полноценные device/data QA отдельно, два test accounts обязательны. Сохранить санитизированный отчёт и PR. Не сохранять App ID/URL/token в Git. Production publication запрещена. Эта запись заменяет предыдущие статусы.
