# Task 003 — отчёт исправлений Review R1–R3 и R1-client

**Статус:** исправления подготовлены в ветке `task/003-telegram-progress` для повторной независимой приёмки PR #3. Task 003 остаётся активным. Merge, remote migration, `tgcloud push/run`, Release, Deploy и Telegram publication не выполнялись.

## R1 — conditional delete, replay и восстановление

`deleteProgress` теперь требует `{ expectedGeneration }`. Одно условное SQLite `UPDATE ... WHERE generation = :expected_generation RETURNING generation` линеаризует очистку и закрывает старые write requests. При replay, когда текущее поколение равно ожидаемому плюс один, сервер не увеличивает его снова и повторяет только удаление строк меньших поколений. Это покрывает потерянный ответ и поздний duplicate; новые строки текущего поколения остаются. При более позднем поколении ответ — `GENERATION_CONFLICT`.

Физический cleanup выполняется отдельным `DELETE generation < current`. Если он завершается ошибкой после bump, `CLEANUP_PENDING` сообщает, что fence уже применён, но старые строки ещё могут оставаться скрытыми. Повтор с исходным expected generation безопасно завершает уборку. Если ответ на bump/cleanup потерян, тот же запрос может быть replay; запоздалый rating со старым generation всегда конфликтует.

Тесты на настоящем SQLite (`node:sqlite`) проверяют повтор после новых записей, одновременные удаления, concurrent save/delete, потерянный результат через cleanup failure и retry, старый save после bump и сохранение записи нового поколения при отложенной уборке.

### R1-client — неизменный token незавершённого удаления

До отправки нового delete UI записывает исходный `expectedGeneration` в отдельный localStorage marker. Его не меняют `getProgress`, `getNextEntry`, получение новой карточки или reload. `CLEANUP_PENDING` и неопределённый ответ оставляют marker; повтор после reload отправляет тот же generation с `retryCleanupOnly: true`. Серверная cleanup-only ветка не делает bump и удаляет только строки `generation < current`, если текущее поколение уже выше исходного. Неподтверждённый сдвиг generation не перепривязывает запрос; начать новую очистку можно отдельным подтверждением.

Chromium regression проверяет CLEANUP_PENDING + reload и потерю ответа после успешного удаления + reload. В обоих сценариях второй device создаёт запись текущего поколения перед retry; сохранён исходный expectedGeneration, retry-only flag включён, и новая строка остаётся. Unit tests отдельно проверяют marker read/write/clear, corrupt/access failures, неверный retry flag, отсутствие generation bump и cleanup-only retry через несколько поколений.

## R2 — Browser-only local progress

Когда в странице нет `Telegram.WebApp.Serverless.call`, browser-only режим хранит SRS progress в origin-scoped `localStorage` по ключу `englishwords:progress:starter-v1`. Данные не содержат Telegram ID, не отправляются серверу и не объединяются с SQLite progress. Они переживают reload в том же профиле. Кнопка очистки удаляет локальный ключ.

Локальное хранение разделяется профилями браузера, но не пользователями внутри одного профиля. Privacy notice это раскрывает. Если Telegram endpoint доступен, но падает, приложение не переключается в local mode. Невалидные данные не перезаписываются молча; quota/access errors показываются безопасно.

Browser-only SRS рассчитан на одну активную вкладку. localStorage не даёт межвкладочный compare-and-swap для составного read-modify-write: параллельные окна того же origin могут перезаписать изменения друг друга. Слияние через `storage` event или locks не реализовано; это ограничение описано в Task 003 и privacy notice.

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
- `npm test` — **153/153 PASS**.
- Chromium progress QA — **PASS**: cleanup pending, потеря ответа после применения delete, reload и новая запись текущего поколения от второго устройства до cleanup-only retry.
- B13/B14 lifecycle и checksum checks — PASS; production manifest — 150 approved / 0 planned.
- Server catalog validator — 150/150; `validate:tgcloud` — 13 runtime modules.
- Existing browser QA — PASS; progress browser QA — PASS; animation pilot v1/v2 and 002C-B QA — PASS.
- Локально использован Node `v24.24.0`; `.nvmrc` закрепляет Node `v26.15.0`, проверенный GitHub Push/PR CI на опубликованном HEAD (ссылки — в PR #3).

## Текущая официальная документация

Официальные [Telegram Serverless](https://core.telegram.org/bots/serverless/) и [Telegram Mini Apps](https://core.telegram.org/bots/webapps) повторно проверены 21.12.2026. Serverless документирует verified `ctx.initData`, `EndpointError` через `err.parameters`, raw `db.run`/named bindings и `rows` для `RETURNING`. Mini Apps также документируют Bot API 9.0+ DeviceStorage; browser-only режим использует отдельный origin-scoped localStorage, а синхронизируемый прогресс остаётся в SQLite. Node mock QA не заявляется как remote Telegram QA.

## Контент и animation gates

Все 150 утверждённых карточек, IPA, изображения и manifest сохранены. Production остаётся 150 approved / 0 planned. Runtime для принятых SVG и схема/import/runtime B11 Animated WebP `fast/slow` остаются отдельными задачами в ROADMAP и не менялись этим исправлением.
