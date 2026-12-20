# Архитектура EnglishWords

## Платформа

Telegram Mini App и Telegram Serverless — целевые runtime. Внешний хостинг, VPS и отдельная БД не используются. Frontend — нативные HTML/CSS/ES modules, локальная сборка Vite. Telegram runtime — JavaScript в изолированном V8; доступные импорты: Telegram `sdk` и локальные `.js` modules внутри `tgcloud/`.

## Учебный каталог

`data/content/starter-v1.json` — единственный авторский каталог на 150 стабильных ID. `data/content/assets-v1.json` — manifest статических ресурсов, все 150 WebP утверждены. Mini App использует исходный каталог и разрешённые пути ресурсов. Для Serverless генерируется проекция только `{ id, category }` в `tgcloud/lib/catalog.js`; `scripts/generate-server-catalog.mjs --check` сравнивает её с исходником и проверяет состав approved assets. Проекция не редактируется вручную. `data/catalog.json` остаётся историческим fixture.

Task 003 не меняет каталог, manifest, изображения и IPA. SVG `ew-0040`/`ew-0133` пока не подключены к runtime; Animated WebP `fast/slow` остаются вне production и описаны отдельными animation gates в [Roadmap](ROADMAP.md).

## Mini App и бот

- `/start` и `/help` обрабатываются только в приватном чате. Launch link формируется как Telegram Main Mini App deep link `https://t.me/<botusername>?startapp` из `api.getMe()`; его открытие требует, чтобы Main Mini App был настроен в BotFather. Bot/App ID и удалённая конфигурация ещё не проверялись.
- Mini App вызывает `getProgress`, `getNextEntry`, `saveReview` и `deleteProgress` через официальный `Telegram.WebApp.Serverless.call`.
- Serverless сам проверяет Mini App init data; endpoint дополнительно требует безопасный numeric `ctx.initData.user.id`. Клиент не отправляет Telegram ID и не авторизуется через `initDataUnsafe`.
- До раскрытия ответа кнопки самооценки скрыты. Если endpoint недоступен, приложение показывает, что браузерный прогресс не сохраняется; отложенной offline очереди нет.

## SQLite-прогресс и конкурентность

`tgcloud/schema.js` описывает `user_progress` и `progress_generations`. Первичная уникальность прогресса — `(user_id, entry_id)`; foreign keys не используются. Ограничения базы проверяют идентификаторы, диапазон серии, counters, result, timestamps и revision.

Revision первой записи равна 1; клиент отправляет `expectedRevision: 0` вместе с прочитанным generation. Один условный `INSERT ... SELECT ... ON CONFLICT ... DO UPDATE ... RETURNING` разрешает:

- новый row только для текущего generation и `expectedRevision: 0`;
- update существующего row только при точном совпадении generation и revision;
- перенос старого row после сброса только при revision 0, с полным обнулением истории и новой revision 1.

Устаревший запрос получает стабильный `REVISION_CONFLICT`, без изменения counters. `saveReview` полностью вычисляет SRS v1 внутри этой атомарной команды; серверное время задаёт `due_at`.

Сброс линейризуется единственным `UPDATE progress_generations ... RETURNING`, который сразу меняет поколение и блокирует все запоздавшие запросы. Затем отдельный `DELETE` убирает только предыдущие поколения. Он может удалить физические строки старого поколения, но не затронуть новую оценку, созданную после смены поколения. Остаётся технический generation row с Telegram ID; этот факт показан в подтверждении удаления и должен быть учтён в итоговом privacy notice. Удаление повторяемо и ограничено одним пользователем.

## Проверки и границы внешней среды

Тесты находятся вне `tgcloud/`. `node:sqlite` прогоняет те же raw SQLite statements, что вызывает `sdk/db`, включая concurrent insert/update, delete/recreate ABA и гонку уборки. Browser QA мокирует Telegram endpoints и проверяет reveal, save, conflict, delete и browser-only fallback. Module validator блокирует Node.js APIs, package imports и некорректное расположение runtime modules.

`npm run build:release` только создаёт и проверяет локальный payload. `tgcloud push`, remote `tgcloud migrate`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication не выполняются без отдельного разрешения владельца.

## Версии

Разработка закреплена на Node.js 26.15.0 и npm 11.21.3. CLI `@tgcloud/cli` 0.3.0 и его SDK contract проверяются отдельно от Telegram Serverless runtime версии. Для платформы сохраняются локальный тест и GitHub Actions; реальный Bot/App ID и staging пока не подтверждены.
