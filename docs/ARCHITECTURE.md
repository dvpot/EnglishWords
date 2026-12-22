# Архитектура EnglishWords

## Платформа

Telegram Mini App и Telegram Serverless — целевые runtime. Внешний хостинг, VPS и отдельная БД не используются. Frontend — нативные HTML/CSS/ES modules, локальная сборка Vite. Telegram runtime — JavaScript в изолированном V8; доступные импорты: Telegram `sdk` и локальные `.js` modules внутри `tgcloud/`.

## Учебный каталог

`data/content/starter-v1.json` — единственный авторский каталог на 150 стабильных ID. `data/content/assets-v1.json` — manifest статических ресурсов, все 150 WebP утверждены. Mini App использует исходный каталог и разрешённые пути ресурсов. Для Serverless генерируется проекция только `{ id, category }` в `tgcloud/lib/catalog.js`; `scripts/generate-server-catalog.mjs --check` сравнивает её с исходником и проверяет состав approved assets. Проекция не редактируется вручную. `data/catalog.json` остаётся историческим fixture.

Task 003 не меняет каталог, manifest, изображения и IPA. Для Task 004 SVG Runtime работает только с двумя SHA-approved scenes; B11 Animated WebP `fast/slow` остаются вне production до отдельного SHA-bound Review ([Roadmap](ROADMAP.md)).

## Mini App и бот

- `/start` и `/help` обрабатываются только в приватном чате. Launch link формируется как Telegram Main Mini App deep link `https://t.me/<botusername>?startapp` из `api.getMe()`; его открытие требует, чтобы Main Mini App был настроен в BotFather. Bot/App ID и удалённая конфигурация ещё не проверялись.
- Mini App вызывает `getProgress`, `getNextEntry`, `saveReview` и `deleteProgress` через официальный `Telegram.WebApp.Serverless.call`.
- Serverless сам проверяет Mini App init data; endpoint дополнительно требует безопасный numeric `ctx.initData.user.id`. Клиент не отправляет Telegram ID и не авторизуется через `initDataUnsafe`.
- До раскрытия ответа кнопки самооценки скрыты. Если Telegram Serverless API отсутствует, browser-only режим сохраняет прогресс в локальном `localStorage`. При ошибке доступного Telegram endpoint приложение не переключается на локальный режим и не создаёт несинхронизированную копию.
- Browser-only записи принадлежат origin и профилю браузера, не связаны с Telegram user и не синхронизируются; пользователи с доступом к общему профилю видят одну локальную копию. Изоляция между разными профилями — зона хранения браузера.

## SQLite-прогресс и конкурентность

`tgcloud/schema.js` описывает `user_progress` и `progress_generations`. Первичная уникальность прогресса — `(user_id, entry_id)`; foreign keys не используются. Ограничения базы проверяют идентификаторы, диапазон серии, counters, result, timestamps и revision.

Revision первой записи равна 1; клиент отправляет `expectedRevision: 0` вместе с прочитанным generation. Один условный `INSERT ... SELECT ... ON CONFLICT ... DO UPDATE ... RETURNING` разрешает:

- новый row только для текущего generation и `expectedRevision: 0`;
- update существующего row только при точном совпадении generation и revision;
- перенос старого row после сброса только при revision 0, с полным обнулением истории и новой revision 1.

Устаревший запрос получает стабильный `REVISION_CONFLICT`, без изменения counters. `saveReview` полностью вычисляет SRS v1 внутри этой атомарной команды; серверное время задаёт `due_at`.

`deleteProgress` принимает обязательный `expectedGeneration`. Одно условное `UPDATE progress_generations ... WHERE generation = :expectedGeneration RETURNING` линеаризует очистку и блокирует все запросы прежнего поколения. UI до запроса сохраняет исходное поколение pending операции отдельно от `currentGeneration`. После CLEANUP_PENDING, потери ответа или reload он передаёт исходный токен с `retryCleanupOnly: true`. Эта ветка не увеличивает generation, требует `current > expected` и повторяет только удаление строк ниже текущего generation. Она сохраняет активные строки даже если с момента исходного запроса было несколько поколений. Если сдвиг поколения ещё не виден, исходный маркер не заменяется текущим generation; новое удаление требует отдельного подтверждения.

Физическая очистка — отдельный `DELETE` с условием `generation < current`. При ошибке он не отменяет fence: endpoint сообщает `CLEANUP_PENDING`, старые строки остаются недоступными в snapshot. Cleanup-only retry с исходным `expectedGeneration` повторяет только уборку; новая оценка после fence не удаляется. Для дополнительной очистки после позднего сбоя будущий запрос с актуальным generation удаляет все более ранние строки.

В `progress_generations` бессрочно остаётся Telegram numeric ID и generation; отдельного hard-delete endpoint сейчас нет. Privacy note в приложении и `/help` прямо говорят, что удаление карточек/оценок не удаляет все связанные персональные данные. Срок хранения скрытых старых SQLite-строк после ошибки cleanup не ограничен до повторного cleanup. Полные требования см. в [privacy notice](PRIVACY.md).

## Проверки и границы внешней среды

Тесты находятся вне `tgcloud/`. `node:sqlite` прогоняет те же raw SQLite statements, что вызывает `sdk/db`, включая concurrent insert/update/delete, safe delete replay, lost response, failed-cleanup retry, delete/recreate ABA и гонку уборки. Browser QA отдельно мокирует Telegram endpoints и проверяет recovery без удалённой платформы, а browser-only flow — local save, reload, изоляцию профилей и локальное удаление.

`npm run build:release` только создаёт и проверяет локальный payload. `tgcloud push`, remote `tgcloud migrate`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication не выполняются без отдельного разрешения владельца.

Browser-only SRS использует `localStorage` и рассчитан на одну активную вкладку. Отдельные методы Storage синхронны, но составной read-modify-write не является межвкладочной транзакцией или compare-and-swap; параллельные вкладки одного origin могут перезаписать изменения друг друга. UI не координирует такие записи через `storage` event или locks. Для конкурентной работы предусмотрен Telegram/SQLite mode ([WHATWG HTML Standard](https://html.spec.whatwg.org/multipage/webstorage.html#the-localstorage-attribute)).

## Учебные режимы и animation runtime Task 004

Очередь карточек остаётся SRS-first: due повторения выбираются раньше новых карточек как в endpoint `getNextEntry`, так и в browser-only store. Учебный экран поддерживает EN→RU, RU→EN, выбор ответа, аудирование и сводку. Нового API, таблиц, карточек или пользовательских метрик нет.

Четыре варианта ответа строятся только из карточек того же `partOfSpeech`, с уникальными нормализованными текстами ответа. Исключены девять пар с перекрывающимися значениями: `bathroom/room`, `do/make`, `get/take`, `go/walk`, `hear/listen`, `in/on`, `near/next to`, `say/speak`, `look/see`. Проверка перебирает все 3,359 same-POS pairs в каталоге; `up` и `down` переходят к обычному раскрытию карточки в обоих направлениях.

Правильность quiz-ответа хранится только в текущем UI состоянии и не меняет SRS. После ответа приложение показывает правильный вариант; отдельные действия «Запомнил» и «Повторить» вызывают существующий `saveReview` не больше одного раза для текущей карточки. До reveal не отображаются статическое изображение, его alt, IPA, примеры или синтез речи, способные подсказать ответ. Аудирование запускается только по нажатию кнопки и доступно лишь при найденном голосе `en-US`; другой английский locale не используется как скрытый fallback. Интерфейс прямо помечает аудио как синтез речи, а не запись носителя. Сводка показывает существующие `reviewed`, `due`, `new`, `total`, `reviewCount` и `againCount` без истории и аналитики.

SVG runtime поддерживает только exact SHA allowlist clock/three. После reveal проверяются decode, 512×512 dimensions, точный локальный путь, MIME и SHA фактически отданных poster bytes, затем выдерживаются согласованные 400 ms. Перед scene fetch, mount и Replay повторно проверяются document visibility, Telegram active state, page lifecycle, reduced motion и общая сохраняемая настройка. SVG bytes проходят SHA и строгий tag/attribute gate до inline mount. Stop сохраняется при рендере той же карточки; выход из reduced motion и возвращение из lifecycle показывают ручной Replay без autoplay. Pending poster Blob хранит image, URL и исходный `src`; отмена при Stop, deactivation или Replay отзывает URL и возвращает исходный `src`, только если image всё ещё ссылается на этот URL. Stale request, mismatch и ошибки оставляют постер.

Для B11 Animated WebP выделены отдельные schema, validator, importer и `app/src/animated-webp.js`. `main.js` подключает runtime через optional production manifest и SHA Review imports; resolver fail-closed без обоих импортированных артефактов и точного Review digest. Runtime связывает отображаемый poster с SHA-проверенным Blob, проверяет SHA выбранного варианта и RIFF/ANMF metadata, защищает состояние и Blob URL от устаревших async ответов, подключает новую image до `src` и проверяет frame 1 при autoplay/Replay. Pending poster Blob имеет тот же безопасный ownership и replay lifecycle, что и SVG runtime. Вариант выбирается по CSS×DPR из 512/768/1024, не выше 1024; предусмотрены poster-first, один активный scene, Stop/Replay и lifecycle gate. Независимый Review принял все 23 SHA ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)); SHA-bound record и exact reviewedHead указаны в [финальном отчёте Task 004](../codex/reports/004-final-checkpoint.md). Importer создал manifest и шесть production WebP, release validation и payload validator подтвердили все bytes. Физический Telegram/WebView QA остаётся отдельным Task 005 gate.

`npm run validate:release` и Vite release gate используют `scripts/release-content-validation.mjs`: он сверяет переданные manifest/Review inputs с деревом, digest Review bytes и полный `validateAnimatedWebpImportState`. Gate не принимает одиночный Review без завершённого импорта, orphan-файлы или повреждённые WebP. После сборки `validateStaticPayload` проверяет тот же SHA-bound Review и все шесть output bytes. Отдельный wrapper сохраняет B14 checksum-bound `scripts/content-validation.mjs` без изменений.

Mobile-first Chromium preflight прошёл по всем 48 сочетаниям четырёх portrait/two landscape viewport, DPR 1–4 и light/dark system color-scheme preference. Проверены overflow, answer privacy до reveal, controls, короткий viewport и slow stale media. Это тест preference; приложение не заявляет dark theme. Точный результат и ограничения указаны в [отчёте 004D](../codex/reports/004d-mobile-preflight.md).

Проверки выполняются локальными Node/Playwright fixtures; regression tests дополнительно отменяют poster decode через Stop/deactivation, запускают Replay и проверяют release Review/import state на временном sandbox с шестью bytes. Chromium не доказывает voice, WebView, платформенную DB или физическое устройство Telegram. Exact HEAD, check, release validation и CI описаны в [контрольной точке 004](../codex/reports/004-final-checkpoint.md), а матрица — в [отчёте 004D](../codex/reports/004d-mobile-preflight.md).

## Версии

Разработка закреплена на Node.js 26.15.1 и npm 11.21.3. CLI `@tgcloud/cli` 0.3.0 и его SDK contract проверяются отдельно от Telegram Serverless runtime версии. Node.js 26.15.1 — актуальный LTS security update на 22.12.2026. Task 005A закрыт; локальный 005B preflight не зависит от временной branch и связывает staging checkout с явным reviewed HEAD. Реальный Bot/App ID и staging пока не подтверждены. Локальная среда Codex использует Node.js 24.24.0, но CI выполняет полный suite на закреплённой Node.js 26.
