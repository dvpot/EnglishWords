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

## Task 005 — 005A закрыт, активен 005B

Этап 005A ограничен локальной подготовкой: актуальная официальная документация Telegram Serverless/SDK/CLI, проверка config/dependencies, staging instructions, rollback и Device QA. Bot/App identity ещё не выбрана, отдельный staging bot не подключён, и commands с удалённым доступом не запускались. Полный порядок см. в [плане staging](STAGING_AND_DEVICE_QA.md).

Актуальные `.nvmrc`, `engines.node` и CI используют Node.js 26.15.1 и npm 11.21.3. CI запускается для ветки `task/005b-staging-identity`. Текущая среда Codex сообщает Node.js 24.24.0, поэтому полные проверки, выполненные здесь, помечаются как запущенные вне поддерживаемого диапазона; это не подтверждает Node 26 CI.

## Актуальная контрольная точка 005B

005A принят (PR #5 comment 7947839487) и объединён в main коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B активен только для локальной подготовки staging Bot/App; удалённые операции явно не разрешены владельцем. Ветка `task/005b-staging-identity`. Codex готовит fail-closed локальный preflight, проверку отсутствия TGCLOUD_TOKEN и изоляции CLI state, owner checklist и тесты. Два тестовых аккаунта обязательны для account-switch QA. URL после первого push не является предварительным условием подготовки. Реальные identity, login/fetch, BotFather, push/migrate/run и публикация требуют отдельных разрешений. Эта контрольная точка заменяет прежние статусы 005A.
