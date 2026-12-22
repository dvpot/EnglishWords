# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено | Нет |
| Task 002 — каталог и статические иллюстрации | Завершено и объединено; 150/150 карточек и assets приняты, B14 Review ACCEPT 9/9 | Нет |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Завершено и объединено (локальный scope) | Production QA отдельно |
| Task 004 — учебные режимы и анимации | Локальный scope завершён и PR #4 объединён в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`; B11 ACCEPT 23/23, шесть вариантов импортированы и проверены | Нет |
| Task 005 — staging и реальные Telegram-клиенты | 005A закрыт; 005B активен — локальная подготовка identity | Закрыть локальный preflight, проверки, отчёт и независимый Review; до 005B подтвердить target identity и staging gates |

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

## Task 005 — активен локально, этап 005A

Владелец активировал Task 005 только в локальном объёме. 005A проверяет текущие официальные Telegram Serverless/SDK/CLI контракты, версии зависимостей и конфигурацию проекта, подготавливает отдельный staging identity plan, rollback, Device QA и инструкцию BotFather. Выполнение `tgcloud login/fetch/push/migrate/run`, webhook changes, Deploy и Telegram publication не разрешено.

Текущий `tgcloud.jsonc` задаёт `static.source: "dist"` и не содержит environment switch или Bot/App ID. Официальный CLI 0.3.0 привязывает проект к bot/app через локальный CLI access token, поэтому staging требует отдельного bot/app и изолированного `.tgcloud/` state. Точные действия, ожидаемые результаты и границы текущего native keyboard QA — в [плане staging](../docs/STAGING_AND_DEVICE_QA.md); результаты локального этапа — в [отчёте 005A](../codex/reports/005a-staging-preflight.md).

Task 004 использовал Node.js 26.15.1 и npm 11.21.3. `.nvmrc`, `engines.node` и CI синхронизированы с Node.js 26.15.1 LTS security update. Текущая среда исполнителя Node.js 24.24.0 не соответствует этому диапазону; её локальные проверки нужно отметить как неподдерживаемую среду и не считать подтверждением CI на Node 26.

## Актуальная контрольная точка 005B

005A принят (PR #5 comment 7947839487) и объединён в main коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B активен только для локальной подготовки staging Bot/App; удалённые операции явно не разрешены владельцем. Ветка `task/005b-staging-identity`. Codex готовит fail-closed локальный preflight, проверку отсутствия TGCLOUD_TOKEN и изоляции CLI state, owner checklist и тесты. Два тестовых аккаунта обязательны для account-switch QA. URL после первого push не является предварительным условием подготовки. Реальные identity, login/fetch, BotFather, push/migrate/run и публикация требуют отдельных разрешений. Эта контрольная точка заменяет прежние статусы 005A.
