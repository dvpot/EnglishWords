# EnglishWords

Мини-приложение Telegram для изучения английских слов с русским переводом. В утверждённом каталоге 150 учебных единиц с проверенной en-US IPA и статическими WebP-иллюстрациями.

## Текущее состояние

Task 002 завершён и объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Все 150/150 карточек и иллюстраций приняты; итоговый B14 Review — ACCEPT 9/9 ([PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)).

Task 003 закрыт в локальном scope и объединён в `main` коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 и гарантии Task 003 сохранены. `/start`, `/help`, Mini App endpoints, SQLite и browser-only прогресс не менялись в Task 004A. Реальные Telegram ID, приложение и база не подключались.

Task 004 закрыт в локальном scope и PR #4 объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. 004A Review R1–R4 исправлен: полный ответ раскрывается после quiz selection, summary защищена от устаревших запросов, аудирование использует только локальный en-US voice и учитывает async errors/lifecycle, а фактический каталог проверяется по всем 3,359 same-POS pairs. Девять неоднозначных пар исключены; `up`/ew-0149 и `down`/ew-0150 используют fallback с раскрытием в обоих направлениях.

004B закрывает замечания Review 7922572663: lifecycle gate проверяется перед запуском, загрузкой и Replay; runtime подтверждает SHA фактически показанных poster bytes; общий выключатель анимаций сохраняется в localStorage; Stop сохраняется при рендере той же карточки; после снятия reduced motion доступен ручной Replay без autoplay. SHA и timing clock/three не менялись.

Для 004C независимый SHA-bound B11 Review — ACCEPT 23/23 ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)); record закреплён commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926` за `reviewedHead` `99dba5aa714364d5d52848f1faa89fe674db2535`. Существующий importer создал manifest и все шесть fast/slow production WebP. Runtime управляет pending poster Blob URL по владельцу: Stop, deactivation и Replay во время decode восстанавливают исходный `src` только пока изображение всё ещё владеет соответствующим URL. Подробности и SHA — в [пакете B11 Review](codex/reviews/004c-b11-animated-webp-review-request.md) и [финальном отчёте Task 004](codex/reports/004-final-checkpoint.md).

Release validation проверяет точные Review bytes и шесть импортированных production SHA. Review без завершённого импорта, orphan output или испорченные байты блокируют validation. Итоговый payload validator повторно проверяет все шесть WebP и binding к Review SHA. B14 checksum-bound `scripts/content-validation.mjs` сохранён без изменений; npm-команда `validate:content` использует release-aware wrapper в draft mode.

Mobile-first Chromium preflight прошёл все 48 комбинаций: шесть portrait/landscape viewports × DPR 1–4 × light/dark system color-scheme preference. Проверены полный reveal flow, отсутствие горизонтального overflow, answer privacy, controls, короткая высота и медленный устаревающий запрос. Dark preference не означает реализованную тёмную тему приложения. Матрица и ограничения описаны в [отчёте 004D](codex/reports/004d-mobile-preflight.md). Реальный Telegram WebView/device QA остаётся отдельным gate.

Итоговые локальные проверки под Node.js 26.15.1: `npm run check` — PASS, 184/184 unit tests и все browser QA; `npm run validate:release` — PASS, 150 карточек, 150 статических ресурсов, 2 SVG и 6 SHA-bound Animated WebP; `npm run build:release` создал локальный проверенный payload. Первый staging push 005C принят, PR #9 объединён в `main`. Двухэтапная staging SQLite migration завершена: созданы две schema tables, read-only metadata подтвердила 12 CHECK и индекс `user_progress_user_generation_due_idx`, schema sync PASS. Физический Telegram/WebView, safe-area, keyboard, production privacy и account-switch QA остаются в [Task 005](codex/tasks/005-staging-and-telegram-clients.md). Конфигурация, rollback и Device QA описаны в [плане staging](docs/STAGING_AND_DEVICE_QA.md). Результаты Task 004 — в [финальной контрольной точке](codex/reports/004-final-checkpoint.md).

## Разработка

Закреплённая среда: Node.js 26.15.1, npm 11.21.3, Vite 8.4.3, Ajv 8.20.0, `@tgcloud/cli` 0.3.0 и Playwright 1.66.0. Зависимости устанавливаются через `npm ci`; Chromium при необходимости — `npx playwright install chromium`.

- `npm run check` — полный набор тестов, контентных и runtime-проверок, сборочных и браузерных QA.
- `npm run dev` и `npm run build` работают с черновым приложением; результат `build` — `dist-draft/`.
- `npm run build:release` формирует и проверяет локальный `dist/`; команда не публикует приложение.
- `npm run validate:release` проверяет release-контент, SHA-bound Animated WebP Review/import state и целостность production bytes без сборки payload.
- `npm run validate:server-catalog` проверяет генерируемую проекцию 150 ID/категорий для Serverless по `starter-v1.json`.
- `npm run validate:tgcloud` проверяет расположение модулей и разрешённые SDK/relative imports.
- `npm run pilot:animation:004c:qa` проверяет B11 Runtime через in-memory SHA Review fixture на шести candidate files; fixture не является production Review и не открывает import gate.
- `npm run task:004:mobile-qa` выполняет mobile-first Chromium preflight приложения.
- `npm run staging:preflight -- --expected-app-id <id> --expected-head <git-sha> --expected-payload-sha256 <sha256>` офлайн сверяет staging CLI state и точный release payload для указанного reviewed HEAD в отдельном staging worktree. Ветка разработки не фиксируется. Команда не запускает Telegram Serverless CLI.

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
- [Task 005 — staging и реальные Telegram-клиенты](codex/tasks/005-staging-and-telegram-clients.md)
- [Подготовка staging и Telegram Device QA](docs/STAGING_AND_DEVICE_QA.md)
- [Отчёт 005A — локальная подготовка](codex/reports/005a-staging-preflight.md)
- [Отчёт 005B — локальный staging identity preflight](codex/reports/005b-staging-preflight.md)
- [Отчёт 005B — staging worktree и локальные release gates](codex/reports/005b-staging-worktree.md)
- [Отчёт 005B — staging identity и read-only preflight](codex/reports/005b-staging-connect.md)
- [Отчёт 005C — первое staging-развёртывание](codex/reports/005c-first-staging-push.md)
- [Отчёт 005C — staging SQLite migration и metadata verification](codex/reports/005c-sqlite-migration.md)
- [Контрольная точка 004A](codex/reports/004a-learning-modes-checkpoint.md)
- [Технический план 004B/004C](codex/tasks/004b-004c-animation-plan.md)
- [SHA Review schema 004C](codex/tasks/004c-b11-sha-review.schema.json)
- [Animated WebP production schema](data/content/animated-webp-v1.schema.json)
- [Контрольная точка 004B](codex/reports/004b-svg-runtime-checkpoint.md)
- [Пакет SHA-bound Review B11](codex/reviews/004c-b11-animated-webp-review-request.md)
- [004D mobile-first preflight](codex/reports/004d-mobile-preflight.md)
- [Финальная контрольная точка Task 004](codex/reports/004-final-checkpoint.md)
- [Итоговое закрытие Task 002](codex/reports/002-final-closure.md)
- [Итоговый B14 Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)
- [Атрибуция произношения](data/content/PRONUNCIATION_ATTRIBUTION.md)

Публикация, Release, Deploy, удалённые миграции БД и запуск `tgcloud run` требуют отдельного разрешения владельца. Без согласования эти действия не выполнять.

## Актуальная контрольная точка Task 005

Task 004 закрыт и PR #4 merged в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. Task 005A принят ([PR #5 comment 7947839487](https://github.com/dvpot/EnglishWords/pull/5#issuecomment-7947839487)) и merged в `main` коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. Локальный 005B реализует CLI state/App ID/runtime/source/payload preflight. Проверка привязывает чистый worktree к полному reviewed HEAD и не зависит от имени ветки. Инструкция и результаты приведены в [плане staging](docs/STAGING_AND_DEVICE_QA.md) и [отчёте 005B](codex/reports/005b-staging-preflight.md).

Preflight немедленно завершается при наличии `TGCLOUD_TOKEN`, не читая credentials и не запуская subprocess. Он не печатает token или App ID и проверяет credentials как owner-only файл текущего пользователя без symlink/hardlink. После merge владелец создаёт отдельный worktree на принятом commit, устанавливает только staging CLI state и передаёт ожидаемые App ID, source HEAD и payload SHA. Перед будущим account-switch QA владелец подтверждает два test accounts; Main Mini App URL появится после отдельно разрешённого staging push и не блокирует локальную подготовку 005B.

Владелец разрешил необходимые GitHub fetch/push и PR. BotFather configuration, `tgcloud login/fetch/push/migrate/run`, webhook changes, Merge, Deploy и публикация в 005B запрещены. Каталог 150 ID, SRS v1, B11 media, schema и Task 003 storage/security guarantees не менялись.

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Отдельный staging worktree на этом commit подготовлен; `npm ci`, `npm run check`, `npm run validate:release` и `npm run build:release` прошли под Node.js 26.15.1/npm 11.21.3. Подробности и SHA payload: [отчёт 005B](codex/reports/005b-staging-worktree.md). CLI state, credentials и App ID отсутствуют, поэтому настоящий identity preflight пока BLOCKED. Владелец должен приватно подтвердить App ID и изоляцию staging от production; перед account-switch нужны два test accounts. Login/fetch/push/migrate/run, BotFather configuration, webhook, Deploy, publication и Merge не разрешены.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Локальный staging preflight прошёл после приватной сверки expected App ID. Fetch/status/diff показали пустой remote module/schema/schedule/static state на revision 0 и webhook in sync; локально к отдельному push подготовлены 13 modules и 162 static files. Сводка и план SQLite migration: [отчёт 005B](codex/reports/005b-staging-connect.md). Значение App ID и credentials не сохранены. SQLite data не читались; исторические записи не исключены. `tgcloud push/migrate/run`, webhook changes, BotFather configuration, Deploy, Merge и публикация запрещены. Перед account-switch QA нужны два test accounts.

## Актуальная контрольная точка — 005C первый staging push

Первый staging push завершён: после повторного preflight и сверки revision 0 выполнен один обычный push без force. Post-push fetch/status/diff подтверждают revision 1, 13 modules, 162 static files up to date, чистый diff и webhook in sync. Schema migration не выполнялась; CLI сообщил о двух новых таблицах. URL передан владельцу отдельно. Санитизированный отчёт и следующий этап — в [отчёте 005C](codex/reports/005c-first-staging-push.md). Migrate, run, BotFather configuration, webhook changes, Deploy, Merge и production publication остаются запрещены.

## Актуальная контрольная точка — 005C SQLite migration

PR #9 первого staging push merged в `main` коммитом `b3633d3c4dc1562cb9f0c65398bab60bb0fa4afc`. Повторный preflight подтвердил staging identity, source HEAD и release payload. Read-only metadata до migration показала отсутствие application objects; dry-run — ровно две ожидаемые `create_table` операции с PK/UNIQUE и 12 CHECK. `tgcloud migrate` применил обе операции один раз. Физический metadata check подтвердил таблицы и индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)`; post-migration dry-run вернул `No schema changes`, fetch/status/diff подтвердили revision 1, 13 modules, 162 files up to date, clean diff и webhook in sync. Подробности — в [санитизированном отчёте](codex/reports/005c-sqlite-migration.md). Повторный `tgcloud push`, BotFather configuration, webhook changes, Merge, Deploy и production publication не выполнялись.

## Актуальная контрольная точка — 005C Main Mini App

SQLite migration принята (PR #10 Review 7987009651), merge `f08293afc0f91e88d84b02607558d5b4ed027554`. Активна `task/005c-main-mini-app`. Владелец разрешил подготовку и настройку Main Mini App существующего staging bot. Codex повторяет разрешённые preflight/fetch/status/diff и migration dry-run: revision 1, 13 modules, 162 files, clean diff, webhook/schema in sync; подтверждает фактический HTTPS Mini App URL приватно владельцу, сверяет официальную инструкцию BotFather и готовит короткий checklist. Владелец самостоятельно настраивает Main Mini App с проверенным URL; не публиковать в каталогах, не рекламировать, не менять webhook, не выполнять push/migrate/run. Main Mini App configuration делает точку входа доступной пользователям, знающим bot username; это не приватный access control. Если требуется строгая изоляция, остановиться до настройки и согласовать её. После настройки владелец подтверждает результат без credentials; первый запуск только как согласованный staging smoke test, полноценные device/data QA отдельно, два test accounts обязательны. Сохранить санитизированный отчёт и PR. Не сохранять App ID/URL/token в Git. Production publication запрещена. Эта запись заменяет предыдущие статусы.
