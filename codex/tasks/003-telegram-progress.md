# Task 003 — Telegram Bot, Serverless API, SQLite и хранение прогресса

**Статус:** активно. Task 002 принят и объединён в `main` (merge commit `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`). Владелец принял SRS v1 и активировал Task 003. Рабочая ветка — `task/003-telegram-progress`. Реализация выполняется локально; remote migration, push, Release, Deploy и публикация запрещены без отдельного разрешения.

## Цель и границы

Реализовать приватный Telegram Bot flow, Telegram Serverless API и синхронизируемый SQLite прогресс для текущего каталога `data/content/starter-v1.json`. Пользователь раскрывает карточку, отмечает самооценку и получает новые или наступившие карточки. Сохраняются существующие 150 карточек, IPA, иллюстрации и их manifest.

Вне scope: напоминания, рассылки, платежи, аналитика, внешняя БД, анимационный runtime и Animated WebP. Принятые SVG `ew-0040`/`ew-0133` остаются неиспользуемыми runtime; B11 Animated WebP `fast/slow` остаются кандидатами вне production. Их gates ведутся отдельно в [ROADMAP](../../docs/ROADMAP.md).

## Утверждённый SRS v1

| Оценка | Новая серия | Интервал |
| --- | ---: | ---: |
| Повторить | 0 | 10 минут |
| Запомнил | 1 | 1 день |
| Запомнил | 2 | 3 дня |
| Запомнил | 3 | 7 дней |
| Запомнил | 4 | 14 дней |
| Запомнил | 5 (cap) | 30 дней |

«Повторить» сбрасывает correct streak. Время Unix seconds вычисляет Serverless; Telegram ID, счётчики, due time и revision не принимаются от клиента. SRS v1 — самооценка, не объективное подтверждение владения словом. Расширение учебных режимов относится к Task 004.

## Bot flow

- Только приватные `/start` и `/help`.
- Обработчик берёт `username` бота из `api.getMe()` и выдаёт Telegram Main Mini App link `https://t.me/<botusername>?startapp`. Открытие приложения требует настройки Main Mini App в BotFather. App ID и remote BotFather config не проверялись; это нужно до внешнего QA, но не блокирует локальную разработку.
- `/help` объясняет открытие приложения и удаление прогресса.

## Mini App и endpoints

Mini App использует `Telegram.WebApp.Serverless.call`; Telegram Serverless валидирует init data до исполнения endpoint. На сервере пользователь определяется только `ctx.initData.user.id`. Клиент не отправляет user ID, не авторизуется через `initDataUnsafe` и не ставит незаписанный rating в offline очередь.

| Endpoint | Input | Результат |
| --- | --- | --- |
| `getProgress` | `{}` | generation, агрегаты и текущие записи этого пользователя |
| `getNextEntry` | `{ category?: allowedCategory }` | просроченная карточка или первая новая; если все ожидают срока — ближайший `nextDueAt` |
| `saveReview` | `{ entryId, result, expectedRevision, expectedGeneration }` | сохранённая запись и новая revision; конфликт — `REVISION_CONFLICT` |
| `deleteProgress` | `{}` | новое generation и число физических строк старых поколений, удалённых после fence |

Входные объекты и все идентификаторы проверяются на сервере. Категория и entry ID берутся из сгенерированной серверной проекции `tgcloud/lib/catalog.js`. `scripts/generate-server-catalog.mjs --check` проверяет точное соответствие исходному starter catalog и сохранность 150 approved assets. Проекция содержит только ID/category, без второго ручного каталога.

## SQLite и корректность операций

`progress_generations` содержит `user_id`, монотонный `generation` и `updated_at`. Одна строка на аккаунт остаётся и после очистки как технический ABA fence. `user_progress` содержит одну строку на `(user_id, entry_id)` с generation, SRS counters, `last_result`, timestamps, due time и revision. CHECK constraints защищают допустимые диапазоны; foreign keys не используются.

- Первая запись ожидает revision `0`. Она вставляется только если generation в запросе всё ещё текущий и уникального row нет.
- Обновление допускается только при точном совпадении текущего generation и `expectedRevision > 0`.
- `saveReview` выполняет SRS переход и compare-and-swap одним SQLite `INSERT ... SELECT ... ON CONFLICT ... DO UPDATE ... WHERE ... RETURNING`. stale request не меняет запись.
- При recreation после очистки stale row, если уборка ещё идёт, обновляется в новую запись с чистыми counters, revision `1` и временем создания нового поколения.
- Delete логически линеаризуется отдельным atomic `UPDATE progress_generations ... RETURNING`, который первым увеличивает generation и fence-ит старые запросы. Второй statement удаляет только rows с меньшим generation. Запись, созданная уже после bump, cleanup не удаляет. Повторное удаление безопасно.
- Не использовать неописанную SDK multi-statement transaction. Ошибки наружу возвращаются стабильными кодами без Telegram ID или подробностей хранения.

Техническая generation строка означает, что удаление убирает карточки, оценки и сроки, но не сам Telegram numeric ID. Это показывается в подтверждении удаления и должно быть раскрыто в privacy notice до публикации; окончательное privacy wording отдельно ожидает проверки владельца. Browser-only режим не сохраняет progress, поскольку ранее предложенный browser storage отдельно не утверждался.

## Тестирование и acceptance gates

Все тесты и QA скрипты находятся вне `tgcloud/`. Принимающий набор должен покрывать:

1. Все интервалы SRS v1, сброс streak и cap 5.
2. Контракты, неизвестные IDs/categories, подмену user ID, отсутствующий verified context и безопасные client errors.
3. Concurrent first insert (одна победившая запись), одинаковую revision (один update), изоляцию аккаунтов, stale requests и повторы.
4. Delete/recreate ABA, идемпотентный delete и позднюю очистку, которая не стирает новую запись.
5. Chromium flow: reveal gating, Telegram endpoint mock, rating, conflict recovery, delete confirmation, browser-only unsaved mode и mobile overflow.
6. Generated projection 150 карточек, runtime module validator, полный `npm run check`, локальную payload validation и Push/PR CI на exact HEAD.

Не запускать `tgcloud run`: официальная команда может исполнять модуль с реальной БД и Bot API. Схему/модули проверять локально; никакой remote migration или deployment в этом задании.

## Review amendments

Владелец отдельно потребовал:

- INSERT разрешать только для `expectedRevision = 0` и отсутствующей текущей записи;
- защитить delete/recreate от ABA generation/epoch или эквивалентом с атомарной проверкой;
- проверить concurrent first insert и stale request после delete/recreate;
- не смешивать SRS MVP с Task 004;
- сохранить animation/runtime задачи отдельно;
- не требовать Bot/App ID для локальной реализации, но проверить его перед remote QA.

Эти поправки обязательны и приоритетны над ранней draft-версией этого задания. Merge текущего PR, remote migration, `tgcloud push/run`, Release, Deploy и Telegram publication — отдельные решения владельца.
