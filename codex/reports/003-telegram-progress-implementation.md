# Task 003 — отчёт исправлений Review R1–R3

**Статус:** исправления подготовлены в ветке `task/003-telegram-progress` для повторной независимой приёмки PR #3. Task 003 остаётся активным. Merge, remote migration, `tgcloud push/run`, Release, Deploy и Telegram publication не выполнялись.

## R1 — conditional delete, replay и восстановление

`deleteProgress` теперь требует `{ expectedGeneration }`. Одно условное SQLite `UPDATE ... WHERE generation = :expected_generation RETURNING generation` линеаризует очистку и закрывает старые write requests. При replay, когда текущее поколение равно ожидаемому плюс один, сервер не увеличивает его снова и повторяет только удаление строк меньших поколений. Это покрывает потерянный ответ и поздний duplicate; новые строки текущего поколения остаются. При более позднем поколении ответ — `GENERATION_CONFLICT`.

Физический cleanup выполняется отдельным `DELETE generation < current`. Если он завершается ошибкой после bump, `CLEANUP_PENDING` сообщает, что fence уже применён, но старые строки ещё могут оставаться скрытыми. Повтор с исходным expected generation безопасно завершает уборку. Если ответ на bump/cleanup потерян, тот же запрос может быть replay; запоздалый rating со старым generation всегда конфликтует.

Тесты на настоящем SQLite (`node:sqlite`) проверяют повтор после новых записей, одновременные удаления, concurrent save/delete, потерянный результат через cleanup failure и retry, старый save после bump и сохранение записи нового поколения при отложенной уборке.

## R2 — Browser-only local progress

Когда в странице нет `Telegram.WebApp.Serverless.call`, browser-only режим хранит SRS progress в origin-scoped `localStorage` по ключу `englishwords:progress:starter-v1`. Данные не содержат Telegram ID, не отправляются серверу и не объединяются с SQLite progress. Они переживают reload в том же профиле. Кнопка очистки удаляет локальный ключ.

Локальное хранение разделяется профилями браузера, но не пользователями внутри одного профиля. Privacy notice это раскрывает. Если Telegram endpoint доступен, но падает, приложение не переключается в local mode. Невалидные данные не перезаписываются молча; quota/access errors показываются безопасно.

Unit tests проверяют reload-shaped store recreation, browser-context isolation, SRS, deletion, corrupted data и quota error. Chromium QA проверяет сохранение и повторную загрузку после реального page reload, отдельный контекст, local delete и запрет локального fallback при ошибке Telegram endpoint.

## R3 — retention и privacy

В `docs/PRIVACY.md`, inline notice и Bot `/help` теперь прямо сказано:

- SQLite сохраняет числовой Telegram ID и generation без срока ограничения; hard-delete endpoint не реализован;
- очистка прогресса не является полным удалением всех связанных персональных данных;
- старые строки после cleanup failure могут оставаться скрытыми до retry/следующего cleanup; автоматического TTL/job нет;
- browser localStorage локален, не synced и доступен в рамках профиля браузера.

До будущих Release/Deploy владелец должен отдельно утвердить публичную policy и требования к hard delete. Сейчас remote migration и публикация не проводились.

## Проверки

- `npm run check` — **PASS**.
- `npm test` — **147/147 PASS**.
- B13/B14 lifecycle и checksum checks — PASS; production manifest — 150 approved / 0 planned.
- Server catalog validator — 150/150; `validate:tgcloud` — 13 runtime modules.
- Existing browser QA — PASS; progress browser QA — PASS; animation pilot v1/v2 and 002C-B QA — PASS.
- Локально использован Node `v24.24.0`; `.nvmrc` закрепляет Node `v26.15.0`. Новые commit SHA должен подтвердить GitHub Push/PR CI на pinned версии.

## Текущая официальная документация

Официальные [Telegram Serverless](https://core.telegram.org/bots/serverless/) и [Telegram Mini Apps](https://core.telegram.org/bots/webapps) повторно проверены 21.12.2026. Serverless документирует verified `ctx.initData`, `EndpointError` через `err.parameters`, raw `db.run`/named bindings и `rows` для `RETURNING`. Mini Apps также документируют Bot API 9.0+ DeviceStorage; browser-only режим использует отдельный origin-scoped localStorage, а синхронизируемый прогресс остаётся в SQLite. Node mock QA не заявляется как remote Telegram QA.

## Контент и animation gates

Все 150 утверждённых карточек, IPA, изображения и manifest сохранены. Production остаётся 150 approved / 0 planned. Runtime для принятых SVG и схема/import/runtime B11 Animated WebP `fast/slow` остаются отдельными задачами в ROADMAP и не менялись этим исправлением.
