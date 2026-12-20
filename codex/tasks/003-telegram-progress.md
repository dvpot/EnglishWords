# Task 003 — Telegram Bot, Serverless API, SQLite и хранение прогресса

**Статус:** активно. Task 002 принят и объединён в `main`; SRS v1 утверждён. Реализация и устранение Review R1–R3 ведутся в `task/003-telegram-progress`, PR #3. Merge, remote migration, `tgcloud push/run`, Release, Deploy и Telegram publication запрещены без отдельного разрешения.

## Цель и границы

Реализовать private Bot flow, Telegram Serverless API и синхронизируемый SQLite прогресс для `data/content/starter-v1.json`. Сохранить все 150 утверждённых карточек, IPA, статические иллюстрации и manifest.

Вне scope остаются напоминания, рассылки, платежи, аналитика, внешняя БД, motion runtime и Animated WebP. Принятые SVG `ew-0040`/`ew-0133` остаются вне runtime; B11 Animated WebP `fast/slow` остаются вне production с отдельными gates в [ROADMAP](../../docs/ROADMAP.md).

## Утверждённый SRS v1

| Оценка | Новая серия | Интервал |
| --- | ---: | ---: |
| Повторить | 0 | 10 минут |
| Запомнил | 1 | 1 день |
| Запомнил | 2 | 3 дня |
| Запомнил | 3 | 7 дней |
| Запомнил | 4 | 14 дней |
| Запомнил | 5 (cap) | 30 дней |

«Повторить» обнуляет правильную серию. Время, Telegram ID, counters, due time и revision назначаются или проверяются сервером. SRS — самооценка, не объективная проверка знания. Дополнительные учебные режимы принадлежат Task 004.

## Bot и Serverless

- Только private `/start` и `/help`; Main Mini App deep link `https://t.me/<botusername>?startapp` строится через `api.getMe()`.
- Mini App использует официальный `Telegram.WebApp.Serverless.call`. Платформа проверяет init data до endpoint; identity — только `ctx.initData.user.id`.
- Endpoint inputs — plain objects; Telegram ID никогда не приходит от клиента.
- SQLite authoritative для Telegram sync. Raw `db.run(sql, namedParams)` и строки `RETURNING` соответствуют текущему SDK contract. Не предполагать multi-statement transaction.

| Endpoint | Input | Результат |
| --- | --- | --- |
| `getProgress` | `{}` | current generation, summary и строки текущего поколения |
| `getNextEntry` | `{ category?: allowedCategory }` | due/new карточка с generation/revision либо ближайший due time |
| `saveReview` | `{ entryId, result, expectedRevision, expectedGeneration }` | сохранённая строка; stale write — `REVISION_CONFLICT` |
| `deleteProgress` | `{ expectedGeneration, retryCleanupOnly? }` | generation, удалённые старые строки, replay status; stale clear — `GENERATION_CONFLICT` |

Generated server catalog содержит ровно 150 `{id, category}` из авторского starter catalog и проверяет наличие 150 approved assets.

## SQLite запись и удаление

`progress_generations` хранит Telegram numeric ID, монотонный generation и timestamp. `user_progress` хранит одну строку на `(user_id, entry_id)` с SRS, due time и revision. Ограничения БД проверяют идентификаторы, counters, результат, время и revision; foreign keys не используются.

- Rating — один условный UPSERT/`RETURNING`: новая строка только при revision 0, update — только при точном положительном revision и generation.
- `deleteProgress` требует наблюдавшийся `expectedGeneration`. Единственный условный `UPDATE ... WHERE generation = expectedGeneration RETURNING` немедленно fence-ит старые запросы.
- Если `currentGeneration = expectedGeneration + 1`, повтор запроса считается уже применённым: generation не увеличивается снова, выполняется повторная уборка строк с меньшим generation. Это безопасно при потерянном ответе и не удаляет карточки нового generation.
- Клиент до первого запроса сохраняет `expectedGeneration` незавершённой очистки отдельно от `currentGeneration`. При CLEANUP_PENDING, неопределённом ответе или reload повтор отправляет исходное поколение с `retryCleanupOnly: true`. Такой путь не увеличивает generation: он работает только если текущее generation больше исходного и удаляет строки ниже текущего. Новое generation, в том числе оценка с другого устройства после fence, сохраняется. Если сервер ещё не подтвердил сдвиг поколения, маркер не перепривязывается; новое удаление требует отдельного подтверждения.
- Если поколение дальше, `GENERATION_CONFLICT` требует перечитать состояние; запрос не меняет generation и не удаляет текущие записи.
- Затем отдельный `DELETE WHERE generation < currentGeneration` физически убирает старые строки. Если DELETE падает, endpoint возвращает `CLEANUP_PENDING`. Fence уже действует; старые строки не видны в `getProgress`, повтор с тем же expected generation завершает cleanup. Поздняя cleanup никогда не удаляет новые строки.
- Одновременные удаления с одним expected generation сходятся к одному generation. Один запрос делает bump, остальные безопасно replay его; следующая осознанная очистка отправляет актуальный generation.

## Browser-only режим

Когда `Telegram.WebApp.Serverless.call` отсутствует, прогресс хранится в `localStorage` по ключу `englishwords:progress:starter-v1`. Он сохраняется после reload в том же origin/browser profile, не содержит Telegram ID, не передаётся серверу и не синхронизируется. Профиль/устройство может быть общим для нескольких людей; записи там не разделены по учётным записям. «Удалить прогресс» удаляет только локальный ключ.

Browser-only SRS рассчитан на работу в одной вкладке. Операции чтение → изменение → запись всей записи прогресса не имеют атомарного compare-and-swap между вкладками: две вкладки одного origin могут прочитать один снимок и затем перезаписать изменения друг друга. Приложение не использует `storage` event, lock или транзакционное хранилище для слияния таких записей; для параллельной работы откройте Telegram режим с серверным SQLite. `localStorage` общий для окон одного origin и переживает browser reload/session, но атомарность отдельных методов Storage не делает составной SRS read-modify-write транзакцией ([WHATWG HTML Standard](https://html.spec.whatwg.org/multipage/webstorage.html#the-localstorage-attribute), [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)).

Если Telegram Serverless API доступен, но запрос падает, приложение остаётся в Telegram mode и не записывает локальную копию. Это предотвращает расхождение двух хранилищ. Повреждённое localStorage не перезаписывается молча; пользователь может удалить локальную запись.

## Privacy requirements

Подробное уведомление — [docs/PRIVACY.md](../../docs/PRIVACY.md). До публикации пользователь должен видеть:

- какие progress fields сохраняются и что Telegram progress привязан к числовому Telegram ID;
- что очистка карточек/оценок бессрочно оставляет техническую строку ID/generation, hard-delete endpoint отсутствует и команда не означает удаление всех персональных данных;
- что строки старых поколений после сбоя cleanup остаются скрытыми до безопасного retry/следующей уборки; автоматического TTL/cleanup job нет;
- что browser-only localStorage не synced, хранится в текущем профиле и доступен тем, у кого есть доступ к нему.

Privacy wording включён в интерфейс и `/help`. До разрешённых Release/Deploy владелец должен отдельно принять публичную privacy policy и срок/процедуру hard deletion; внешняя публикация не входит в Task 003.

## Регрессионные проверки

Тесты находятся вне `tgcloud/`:

1. Все интервалы SRS v1, streak reset и cap.
2. Concurrent first save и same-revision update; user isolation; invalid API inputs.
3. Delete expectedGeneration, потерянный ответ, delayed duplicate после новых записей, concurrent delete/save, cleanup failure и retry без удаления новых строк.
4. Browser localStorage: reload, отдельные browser contexts, очистка, SRS, corrupt data и quota failure.
5. Chromium Telegram mock flow: ratings, revision conflict, CLEANUP_PENDING, lost-response/reload retry with original expectedGeneration, second-device review before cleanup-only retry, identity boundary; отдельно browser-only save/reload/delete и отсутствие fallback при Telegram API error.
6. Generated 150-entry catalog, runtime module rules, полный `npm run check`, release payload validation и Push/PR CI exact HEAD.

Mock QA доказывает только локальные кодовые пути, не работу с удалённым Bot/App ID, реальным Telegram SDK, БД или WebView. `tgcloud run` не запускать, поскольку он исполняет локальный код с реальными Bot API/БД.

## Review R1–R3

- **R1 / R1-client:** серверное условное удаление и persisted исходное поколение клиента; cleanup-only retry не меняет generation, переживает reload/lost response/CLEANUP_PENDING и оставляет новые строки активного поколения.
- **R2:** browser-only persistent progress, isolated by browser storage context, с reload/save/delete tests.
- **R3:** долговечность technical ID/generation и остаточных строк, клиентский marker expectedGeneration, retry и отсутствие hard delete раскрыты пользователю и записаны в privacy notice; не заявлять полное стирание.

Сохранить отдельные animation gates. PR представить для повторного независимого Review; merge, remote migration, deploy, release и Telegram publication требуют отдельных разрешений.
