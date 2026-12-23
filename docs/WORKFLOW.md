# Порядок работы

## Ответственность и язык

Владелец утверждает продуктовые решения и разрешает внешние действия. Codex реализует активное задание, проверяет локальное дерево и обновляет PR. ChatGPT выполняет независимый Review. Изменения разрабатывать в рабочей ветке, сверяя её с `main`.

Общение, авторская документация, задания, отчёты и новые commit messages — на русском. Код, API, идентификаторы, команды, логи, английские примеры, сторонние оригинальные справочники и лицензии остаются на исходном техническом языке.

## Цикл задания

1. Прочитать AGENTS.md, README, ROADMAP, архитектуру, миграцию, Telegram Serverless и активное задание.
2. Проверить актуальные GitHub branch/PR HEAD, комментарии Review и CI. Не продолжать работу по устаревшим контрольным точкам.
3. Для функциональности сначала написать тесты, увидеть ожидаемое падение, затем реализовать минимальное решение и повторить проверки.
4. Перед коммитом просмотреть diff, сохранить утверждённые данные и описать точные результаты проверок.
5. После локальных проверок отправить рабочую ветку и представить PR независимому Review. Merge выполняется только после Review и отдельного разрешения.

## Проверки Task 003

`npm run check` запускает полный набор тестов, контентные проверки, Serverless module validator, сборочные проверки и browser QA. Tests и вспомогательные скрипты размещаются вне `tgcloud/`; deployable modules используют только Telegram `sdk` и локальные JavaScript imports.

`npm run build:release` — локальная payload-сборка и проверка, не публикация. `tgcloud push` зеркалирует runtime modules и static output; `tgcloud migrate` отдельно меняет схему реальной БД; `tgcloud run` исполняет код с реальной платформенной БД и может вызвать Bot API. Не запускать эти и другие внешние команды без отдельного разрешения владельца.

Перед разрешённым внешним QA сверить Bot/App ID, целевую identity, runtime modules, `dist/`, pending migration и план отката. Не хранить credentials или пользовательские записи в Git. Не считать зелёный CI разрешением на Merge, Release, Deploy или Telegram publication.

## Исторический статус Task 003

Task 001 и Task 002 завершены. PR #2 merged; 150/150 статических ресурсов приняты, B14 post-import Review — ACCEPT 9/9. Task 003 закрыт в локальном scope и объединён в main коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 утверждён. Production privacy, account-switch и remote QA остаются отдельными gates.

## Task 004 — локальный scope завершён

Task 004 завершён в `task/004-learning-modes`, PR #4 объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. 004A Review CHANGES REQUIRED R1–R4 (comment 7920826886) исправлен: полный ответ раскрывается после выбора, summary защищена от stale response и обновляется после удаления, аудирование ограничено локальным en-US voice с async error/lifecycle handling, а реальные 150 карточек проверяются на 3,359 same-POS pairs и fallback.

004B исправляет Review 7922572663: SVG runtime сверяет реальные poster bytes, проверяет persisted visibility/Telegram/page lifecycle перед activate/replay/mount, сохраняет явный Stop для той же карточки и даёт ручной Replay после возврата из reduced motion. Добавлена сохраняемая общая настройка «Разрешить анимации».

Для 004C независимый B11 Review принят по 23/23 SHA ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)). SHA-bound record закреплён за implementation `reviewedHead` `99dba5aa714364d5d52848f1faa89fe674db2535` и добавлен commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926`. Существующий importer создал production manifest и все шесть Animated WebP. SVG и WebP runtime отслеживают pending poster Blob URL как владельца: Stop, deactivation и Replay возвращают исходный `src` только если image всё ещё указывает на этот URL; stale decode не может отозвать или заменить URL нового Replay. Проверки R14 покрывают обе реализации. [Пакет B11](../codex/reviews/004c-b11-animated-webp-review-request.md) содержит candidate links, SHA и portable review bundle.

Release gate реализован в `scripts/release-content-validation.mjs`. Vite передаёт optional Animated WebP manifest, SHA Review record и digest точных Review bytes; gate вызывает import-state validator, проверяет шесть production bytes и отклоняет partial/orphan state. Итоговая static payload validation повторяет binding Review SHA и проверку каждого output SHA. Без Review/manifest/output закрытый gate остаётся валидным. Исторически checksum-bound `scripts/content-validation.mjs` оставлен без изменений; его B14 SHA проходит прежний verifier.

Mobile-first Chromium preflight прошёл 48 сочетаний viewport×DPR×system color-scheme preference: шесть viewports, DPR 1–4, light и dark. Light/dark — эмулированное системное предпочтение; приложение не заявляет полноценную dark theme. Проверены короткий viewport и медленный stale request. Результаты и границы указаны в [отчёте 004D](../codex/reports/004d-mobile-preflight.md). Chromium не заменяет физическое устройство/Telegram WebView QA.

После импорта `npm run check` прошёл: 184/184 unit tests, validators, B11 Runtime, 48-case mobile Chromium и animation browser QA. `npm run validate:release` проверил 150 entries, 150 static assets, 2 SVG и 6 Animated WebP; `npm run build:release` создал и проверил локальный payload. `scripts/content-validation.mjs` сохранён byte-for-byte; его npm alias использует release-aware wrapper в draft mode. Task 004 завершён и объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`; физические Telegram WebView/device, safe-area, keyboard, production privacy и account-switch проверки вынесены в активный [Task 005](../codex/tasks/005-staging-and-telegram-clients.md). CI exact HEAD указан в [контрольной точке Task 004](../codex/reports/004-final-checkpoint.md). CI не разрешает дополнительные удалённые операции, Release, Deploy или Telegram publication.

## Task 005 — активен локальный 005B

005A принят независимым Review ([PR #5 comment 7947839487](https://github.com/dvpot/EnglishWords/pull/5#issuecomment-7947839487)) и merged в `main` коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B добавляет синтетические проверки, безопасный offline CLI state/App ID/runtime/source/release preflight, инструкцию и отчёт.

Preflight сначала требует полного отсутствия `TGCLOUD_TOKEN`; при наличии ключа, даже пустого, он возвращает fail-closed до чтения файлов и запуска subprocess. Он требует direct owner-only `.tgcloud/credentials` текущего пользователя без symlink/hardlink в чистом worktree, совпадающий expected App ID, закреплённые версии Node/npm, указанный полный reviewed HEAD и exact validated `dist` SHA. Имя branch не ограничивается. Ни `tgcloud`, ни сетевые вызовы не запускаются; ошибки credentials и аргументов sanitised, secret не попадает в вывод или дочерние процессы.

После принятия и merge владельцу следует создать отдельный Git worktree на точном принятом commit, выполнить local release gates и (только после отдельного разрешения) связать в нём отдельный staging CLI state. Preflight запускается из корня этого worktree с reviewed source HEAD и staging App ID; команду можно выполнить на принятом `main` без сохранения временной feature branch.

Два тестовых Telegram accounts обязательны перед будущим account-switch QA. Main Mini App URL появится только после отдельно разрешённого staging push и не является предварительным условием 005B. Владелец разрешил GitHub fetch/push и PR. BotFather configuration, `tgcloud login/fetch/push/migrate/run`, webhook changes, staging, Merge, Deploy и Telegram publication остаются запрещены.

Проект закреплён на Node.js 26.15.1/npm 11.21.3; текущий локальный runtime Node.js 24.24.0 помечается как неподдерживаемый.

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Владелец разрешил подготовку реального staging Bot/App, но не удалённые операции. Рабочая ветка `task/005b-staging-setup`. Следующий шаг: владелец подтверждает наличие отдельного staging bot/app либо отдельно разрешает его создание; фиксирует identity приватно, без токенов в чате/Git. Codex может подготовить локальный worktree на принятом merge commit, закреплённые Node/npm, npm ci, check и release build, без credentials и без Telegram CLI. Полный identity preflight остаётся BLOCKED до отдельного разрешения login и появления credentials. Два тестовых аккаунта обязательны, отсутствие второго означает BLOCKED. Login/fetch/push/migrate/run, BotFather configuration, webhook, Deploy и publication не разрешены. Эта контрольная точка заменяет предыдущие статусы.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Staging preflight прошёл на точном source HEAD после приватной сверки expected App ID. `tgcloud fetch/status/diff` прочитали revision 0: remote modules, schedules, schema declaration и Mini App Files отсутствуют; webhook in sync. Подробности и безопасный план первого push/migration сохранены в [отчёте](../codex/reports/005b-staging-connect.md). CLI credentials остаются только в изолированном staging worktree и не попадают в Git. SQLite data не просматривались. Разрешение ограничено локальным preflight и read-only fetch/status/diff; push, migrate, run, webhook changes, BotFather configuration, Deploy, Merge и публикация запрещены.

## Актуальная контрольная точка — 005C первый staging push

Первый staging push завершён после повторного PASS preflight и совпавшей pre-push сверки. Post-push fetch/status/diff подтверждают revision 1, 13 modules, 162 static files up to date, чистый diff и webhook in sync. Два новых schema tables ожидают отдельной migration; `tgcloud migrate` не запускался. Санитизированный отчёт и migration plan сохранены в [отчёте 005C](../codex/reports/005c-first-staging-push.md); Mini App URL передан владельцу вне Git. Push был единственным разрешённым remote mutation; Run, migrate, webhook changes, BotFather configuration, Deploy, Merge и production publication запрещены.

## Актуальная контрольная точка — 005C SQLite migration

PR #9 первого staging push merged в `main` коммитом `b3633d3c4dc1562cb9f0c65398bab60bb0fa4afc`. Повторный staging preflight прошёл на Node.js 26.15.1/npm 11.21.3; fetch/status/diff подтвердили staging identity, revision 1, 13 modules, 162 static files, clean diff и webhook in sync. Metadata-only pre-check показал, что SQLite application schema пуста. Dry-run показал только две ожидаемые `create_table` операции с утверждёнными PK/UNIQUE и 12 CHECK; они применены одним batch. Metadata-only post-check подтвердил физический индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)` и все table constraints. Post-migration dry-run подтвердил schema sync; fetch/status/diff остались чистыми. `tgcloud run` выполнялся только для read-only metadata по разрешению comment 7984571999. Подробности — в [отчёте 005C SQLite migration](../codex/reports/005c-sqlite-migration.md). Повторный push, BotFather configuration, webhook changes, Merge, Deploy и production publication не выполнялись.

## Актуальная контрольная точка — 005C Main Mini App

SQLite migration принята (PR #10 Review 7987009651), merge `f08293afc0f91e88d84b02607558d5b4ed027554`. Активна `task/005c-main-mini-app`. Владелец разрешил подготовку и настройку Main Mini App существующего staging bot. Codex повторяет разрешённые preflight/fetch/status/diff и migration dry-run: revision 1, 13 modules, 162 files, clean diff, webhook/schema in sync; подтверждает фактический HTTPS Mini App URL приватно владельцу, сверяет официальную инструкцию BotFather и готовит короткий checklist. Владелец самостоятельно настраивает Main Mini App с проверенным URL; не публиковать в каталогах, не рекламировать, не менять webhook, не выполнять push/migrate/run. Main Mini App configuration делает точку входа доступной пользователям, знающим bot username; это не приватный access control. Если требуется строгая изоляция, остановиться до настройки и согласовать её. После настройки владелец подтверждает результат без credentials; первый запуск только как согласованный staging smoke test, полноценные device/data QA отдельно, два test accounts обязательны. Сохранить санитизированный отчёт и PR. Не сохранять App ID/URL/token в Git. Production publication запрещена. Эта запись заменяет предыдущие статусы.
