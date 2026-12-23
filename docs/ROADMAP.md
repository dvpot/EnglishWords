# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено | Нет |
| Task 002 — каталог и статические иллюстрации | Завершено и объединено; 150/150 карточек и assets приняты, B14 Review ACCEPT 9/9 | Нет |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Завершено и объединено (локальный scope) | Production QA отдельно |
| Task 004 — учебные режимы и анимации | Локальный scope завершён и PR #4 объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`; B11 ACCEPT 23/23, шесть вариантов импортированы и проверены | Нет |
| Task 005 — staging и реальные Telegram-клиенты | Первый staging push принят; двухэтапная staging SQLite migration выполнена, metadata/schema sync подтверждены | Завершить физические Telegram/WebView и progress/privacy/account-switch QA по отдельным gates |

Task 002 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Итоговый B14 post-import Review — ACCEPT 9/9 на import HEAD `075b1e635ea6616801106b319cd6d914631989af`, [PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). Полный scope и критерии зафиксированы в [отчёте закрытия](../codex/reports/002-final-closure.md).

## Task 003 — закрыт

Task 003 закрыт в локальном scope и PR #3 merged (`77701e3a230bf45bde86fdf2e4ff5a85dfae844f`). Production privacy, account-switch и реальный Telegram QA остаются gates.

Критические свойства хранения:

- Идентичность берётся только из проверенного Serverless `ctx.initData.user.id`.
- Revision `0` разрешает только первую запись в текущем generation. Повторные rating применяются через условный single-statement SQLite UPSERT с generation/revision compare-and-swap.
- Новая очистка требует наблюдавшийся `expectedGeneration`; UI сохраняет исходное значение pending операции отдельно от меняющегося `currentGeneration`. После потери ответа, reload или CLEANUP_PENDING cleanup-only retry использует исходный token, не делает bump и удаляет только `generation < current`. Новые строки активного поколения переживают retry даже если их записали с другого устройства.
- Cleanup после сбоя возвращает `CLEANUP_PENDING`; устойчивый клиентский marker восстанавливает cleanup-only retry после reload. Если сервер ещё не подтвердил bump, marker сохраняется и не перепривязывается к текущему поколению.
- `progress_generations` бессрочно хранит технический Telegram numeric ID/generation; endpoint hard-delete отсутствует. UI и `/help` раскрывают, что очистка карточек/оценок не удаляет все связанные персональные данные. См. [privacy notice](PRIVACY.md).
- Browser-only режим сохраняет прогресс в origin/profile-scoped localStorage без Telegram ID и синхронизации. Он рассчитан на одну активную вкладку: составной read-modify-write не имеет cross-tab CAS, поэтому параллельные вкладки могут перезаписать изменения друг друга. Переключения на browser-only после ошибки доступного Serverless endpoint нет.

## Task 004 — локальный scope завершён и объединён

Task 004 завершён в локальном scope ветки `task/004-learning-modes`, PR #4 merged коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`. B11 независимый Review — ACCEPT 23/23 SHA ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)); [record](../codex/reviews/004c-b11-animated-webp-sha-review.json) закреплён за implementation `reviewedHead` `99dba5aa714364d5d52848f1faa89fe674db2535` и добавлен commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926`. Итоговый importer создал manifest и шесть production WebP, после чего SHA и payload validation прошли. Полная спецификация этапов Task 004 сохранена в [задании](../codex/tasks/004-learning-modes.md).

### 004A — учебные режимы и Review corrections

Реализованы EN→RU, RU→EN, выбор ответа, ручное аудирование с локальным en-US voice и сводка из существующих SRS-счётчиков. SRS first-due/new queue и Task 003 API/storage не менялись. После ответа раскрываются все поля; до ответа остаются скрыты illustration/alt/ARIA, IPA, примеры и speech controls. Summary защищена request generation от stale response и обновляется после удаления. Аудирование обрабатывает async errors, пропавший voice и lifecycle.

По R4 проверены 3,359 пары карточек одного POS в полном каталоге 150 ID, девять curated ambiguous pairs заблокированы в обоих направлениях. Единственный quiz fallback — `up`/ew-0149 и `down`/ew-0150, оба направления. Unit и browser regressions проверяют фактический каталог и switching/rated-card состояния.

### 004B — SVG Animation Runtime

Реализован fail-closed runtime только для approved `ew-0040`/clock и `ew-0133`/three. Перед задержкой 400 ms сверяются decode и байты фактически показанного poster. Перед запуском, загрузкой и Replay проверяются document visibility, Telegram active state, page lifecycle, reduced motion и общая сохраняемая настройка. Явный Stop сохраняется при повторном рендере той же карточки. Poster Blob имеет явного владельца: Stop, deactivation и Replay во время decode отзывают URL и восстанавливают исходный `src` только пока image указывает на отменённый URL. Возврат не запускает движение автоматически; Replay остаётся ручным. SVG markup проходит строгий allowlist. Параметры clock — 1000+1000 ms, поворот 0→6°; three — последовательное выделение 1200+1200 ms. `assets-v1` и content static validator не менялись.

### 004C — Animated WebP SHA gate

Подготовлены отдельные [production schema](../data/content/animated-webp-v1.schema.json), [SHA Review schema](../codex/tasks/004c-b11-sha-review.schema.json), validator, importer и runtime wiring в `main.js`. Resolver требует imported manifest, отдельный ACCEPT record и совпадающий Review document SHA. SVG и WebP runtime связывают displayed poster с проверенным Blob и освобождают pending poster URL по владельцу; WebP также защищает состояние и playback URL от stale async completion, проверяет SHA выбранного варианта и стартует видимое воспроизведение с frame 1, включая Replay. [Пакет B11 Review](../codex/reviews/004c-b11-animated-webp-review-request.md) содержит moving links, portable bundle и полный SHA set. Независимый Review принял 23/23 binding; импортер создал manifest и ровно шесть production files. B11 сохраняет q82, 512/768/1024 без upscale, 400/500/600/1400 ms, one-shot и 1400 ms hold. Fast 1024 SHA — `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b`; release validation, browser runtime QA и final payload сравнили фактические bytes.

Release gate в `scripts/release-content-validation.mjs` получает manifest, Review object и digest точных Review bytes из Vite, валидирует importer state и сверяет все шесть production SHA. Release блокируется при ACCEPT Review без завершённого импорта, orphan output, расхождении manifest/review bytes или corrupt variant. Static payload validation после сборки повторяет SHA binding и exact file-set check. `scripts/content-validation.mjs` сохранён без изменений, его B14 SHA закреплён lifecycle inventory. Regression tests изолируют gate-closed и static-only fixtures от импортированных WebP; в live source tree все шесть bytes валидируются отдельно.

### 004D — mobile-first QA

Chromium preflight прошёл все 48 сочетаний шести portrait/landscape viewports × DPR 1–4 × light/dark system color-scheme preference; горизонтального overflow нет. Также проверены скрытый ответ до reveal, доступность 44 px controls, короткий viewport и медленный stale scene request. Light/dark preference не является dark theme. Подробности — в [отчёте 004D](../codex/reports/004d-mobile-preflight.md). Отдельно остаются физические safe-area insets, native keyboard, Telegram WebView/device и production privacy/account-switch QA.

Результаты import, полного check, release validation и локальной production payload build зафиксированы в [финальной контрольной точке Task 004](../codex/reports/004-final-checkpoint.md). Physical Telegram/WebView, safe-area, keyboard, production privacy и account-switch QA вынесены в [активный Task 005](../codex/tasks/005-staging-and-telegram-clients.md).

## Task 005 — 005A закрыт, активен локальный 005B

005A принят независимым Review ([PR #5 comment 7947839487](https://github.com/dvpot/EnglishWords/pull/5#issuecomment-7947839487)) и merged в `main` коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B реализует офлайн preflight: `TGCLOUD_TOKEN` fail-closed до любых файловых/process checks; изолированный owner-only, single-link CLI credentials и expected App ID; закреплённые Node.js/npm; чистый worktree с указанным reviewed HEAD без зависимости от branch name; validated `dist` и ожидаемый SHA-256.

Токен не печатается и не передаётся дочерним процессам; при malformed credentials и неожиданном аргументе вывод фиксированный и sanitised. `tgcloud`, Bot API и network calls не запускаются. Настоящие Bot/App identity и `.tgcloud/credentials` владельца не предоставлены, поэтому synthetic fixtures покрывают pass/fail ветки, а настоящий target identity остаётся неподтверждённым. После merge проверку можно выполнить в отдельном worktree на принятом commit без временной task branch. До будущего account-switch QA владелец задаёт два тестовых аккаунта; staging URL после отдельно разрешённого push не нужен для закрытия 005B. Краткая инструкция — в [staging/device guide](../docs/STAGING_AND_DEVICE_QA.md), результаты — в [отчёте 005B](../codex/reports/005b-staging-preflight.md).

Node.js 26.15.1 и npm 11.21.3 закреплены. Локальная среда Codex использует Node.js 24.24.0; локальный staging preflight блокируется по версии. Проектный CI на закреплённом Node.js 26 должен подтверждать полный suite. Владелец разрешил GitHub fetch/push и PR для исправлений Review; BotFather configuration, `tgcloud login/fetch/push/migrate/run`, webhook changes, Telegram staging, Merge, Deploy и публикация запрещены.

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Отдельный staging worktree на этом commit подготовлен; `npm ci`, `npm run check`, `npm run validate:release` и `npm run build:release` прошли под Node.js 26.15.1/npm 11.21.3. Полный SHA-256 payload и состояние CLI описаны в [отчёте staging worktree 005B](../codex/reports/005b-staging-worktree.md). Настоящий identity preflight заблокирован до приватной сверки App ID, изоляции staging и отдельного разрешения login. Для account-switch нужны два тестовых аккаунта.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Staging preflight прошёл на source HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`; read-only fetch/status/diff подтвердили пустые remote modules, schema, schedules и Mini App Files, revision 0 и webhook in sync. Локальный проект содержит 13 modules и 162 static files для будущего разрешённого push. Подробности и migration plan — в [отчёте](../codex/reports/005b-staging-connect.md). Исторические DB records не проверялись. Push, migrate, run, Deploy, webhook changes, BotFather configuration, Merge и публикация запрещены.

## Актуальная контрольная точка — 005C первый staging push

Первый staging push выполнен один раз без force после PASS preflight и проверки ожидаемого remote revision 0. Post-push snapshot: revision 1, 13 modules, 162 static files up to date, diff clean, webhook in sync. CLI оставил schema out of sync по двум новым таблицам (`progress_generations`, `user_progress`); migration не выполнялась. Подробный результат и следующий план — в [отчёте 005C](../codex/reports/005c-first-staging-push.md). URL Mini App передан владельцу отдельно; SQLite rows не проверялись.

## Актуальная контрольная точка — 005C SQLite migration

PR #9 первого staging push merged в `main` коммитом `b3633d3c4dc1562cb9f0c65398bab60bb0fa4afc`. Повторный preflight прошёл под Node.js 26.15.1/npm 11.21.3; fetch/status/diff подтвердили revision 1, 13 modules, 162 static files up to date, clean diff и webhook in sync. До migration metadata-only query показал отсутствие SQLite application objects; dry-run — ровно две ожидаемые create_table операции с PK/UNIQUE и 12 CHECK. Они применены одним batch. Post-check подтвердил физический индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)` и schema sync; повторные fetch/status/diff не выявили изменений. Подробности — в [отчёте 005C SQLite migration](../codex/reports/005c-sqlite-migration.md). Production publication и остальные внешние операции не выполнялись.

## Актуальная контрольная точка — 005C Main Mini App

SQLite migration принята (PR #10 Review 7987009651), merge `f08293afc0f91e88d84b02607558d5b4ed027554`. Активна `task/005c-main-mini-app`. Владелец разрешил подготовку и настройку Main Mini App существующего staging bot. Codex повторяет разрешённые preflight/fetch/status/diff и migration dry-run: revision 1, 13 modules, 162 files, clean diff, webhook/schema in sync; подтверждает фактический HTTPS Mini App URL приватно владельцу, сверяет официальную инструкцию BotFather и готовит короткий checklist. Владелец самостоятельно настраивает Main Mini App с проверенным URL; не публиковать в каталогах, не рекламировать, не менять webhook, не выполнять push/migrate/run. Main Mini App configuration делает точку входа доступной пользователям, знающим bot username; это не приватный access control. Если требуется строгая изоляция, остановиться до настройки и согласовать её. После настройки владелец подтверждает результат без credentials; первый запуск только как согласованный staging smoke test, полноценные device/data QA отдельно, два test accounts обязательны. Сохранить санитизированный отчёт и PR. Не сохранять App ID/URL/token в Git. Production publication запрещена. Эта запись заменяет предыдущие статусы.
