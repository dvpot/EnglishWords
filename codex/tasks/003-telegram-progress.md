# Task 003 — Telegram Bot, Serverless API, SQLite и хранение прогресса

**Статус:** активирован владельцем после Merge PR #2. Реализация разрешена локально; remote migration, deploy и публикация запрещены без отдельного разрешения.

## 1. Цель

Добавить к существующему Telegram Mini App сохранение учебного прогресса на Telegram Serverless. Бот открывает Mini App, Mini App вызывает приватные Serverless endpoints, а SQLite хранит пользовательскую историю повторения и ближайшие сроки. Приложение продолжает использовать единственный каталог <code>data/content/starter-v1.json</code>; новые копии каталога вручную не поддерживать.

## 2. Актуальная платформа и принятые ограничения

Срез документации проверен 21.12.2026:

- Telegram Serverless предоставляет Mini App hosting, endpoints, встроенную SQLite-backed БД, SDK Bot API и <code>@tgcloud/cli</code> 0.3.0. Документация Serverless также указывает <code>tasks</code>, <code>schedules</code>, <code>cache</code> и <code>kv</code>, добавленные 08.12.2026.
- Endpoint вызывается из Mini App через <code>Telegram.WebApp.Serverless.call</code>. Платформа проверяет init data до вызова endpoint и передаёт проверенные данные в <code>ctx.initData</code>; неверная или отсутствующая авторизация отклоняется с 401. На сервере идентификатор берётся только из <code>ctx.initData.user.id</code>.
- Runtime — изолированный V8. В <code>tgcloud/</code> доступны SDK и локальные JavaScript-модули; npm-пакеты, Node.js API, файловая система и прямые внешние сетевые запросы не использовать. Для запросов наружу есть только SDK fetch.
- У встроенной БД есть SQLite query builder и raw SQL через SDK, индексы и unique/check constraints. Foreign keys выключены и не поддерживаются схемой, поэтому целостность нужно обеспечивать кодом. Deploy схемы и применение миграции — отдельные операции.
- Telegram Mini Apps документируют DeviceStorage до 5 MB на пользователя/бота (Bot API 9.0+) и CloudStorage до 1024 ключей на пользователя с лимитом значения 4096 символов (Bot API 6.9+). Эти клиентские хранилища годятся для локального cache/настроек, но не заменяют SQLite как общую авторитетную историю между устройствами.
- Mini Apps changelog указывает Bot API 10.1 от 11.06.2026 как последний опубликованный на момент проверки. Новые методы применять только через feature detection и с доступным fallback.

Источники:

- Telegram Serverless: https://core.telegram.org/bots/serverless/
- Telegram Mini Apps: https://core.telegram.org/bots/webapps
- Telegram Bot API: https://core.telegram.org/bots/api
- Telegram Bot API changelog: https://core.telegram.org/bots/api-changelog

## 3. Предлагаемый объём MVP

### Входит

1. Обработчик приватного <code>/start</code> с коротким русским текстом и кнопкой открытия Mini App; <code>/help</code> повторяет инструкцию открытия и сообщает, где удалить прогресс.
2. Mini App сохраняет существующую карточную логику и добавляет самооценку после раскрытия ответа: «Запомнил» и «Повторить».
3. Serverless endpoints получают прогресс, выбирают следующую новую/срочную карточку, сохраняют самооценку и удаляют прогресс текущего пользователя.
4. SQLite хранит только Telegram numeric user ID, стабильный entry ID, счётчики и timestamps. Имена, username, фото, исходный initData, текст ответов, телеграм-сообщения и история каждого нажатия не сохраняются.
5. Не-Telegram режим сохраняет отдельный браузерный прогресс локально и обозначает его как данные только этого браузера. Он не синхронизируется автоматически с SQLite.

### Не входит

- Напоминания и рассылки, платежи, аналитика, публичный REST API, сторонняя БД, аккаунты за пределами Telegram, таблица сообщений, таблица событий кликов.
- Поддержка анимаций и Animated WebP. Текущие анимационные хвосты описаны в Roadmap отдельно.
- Применение миграции, реальный <code>tgcloud run</code>, webhook change, <code>tgcloud push</code>, Release, Deploy и Telegram publication в рамках написания спецификации.

## 4. Потоки работы

### Запуск

1. Пользователь открывает бота и отправляет <code>/start</code>.
2. Handler отвечает через <code>sdk.api</code> и показывает кнопку Mini App, URL которой задаётся только после проверки Bot/App ID в BotFather.
3. Mini App вызывает <code>getProgress</code>/<code>getNextEntry</code> через официальный <code>Telegram.WebApp.Serverless.call</code>.
4. Если вызов недоступен, интерфейс явно показывает режим: Telegram progress недоступен; локальные браузерные данные имеют отдельную область действия. Не отправлять запись в очередь «на потом» в MVP.

### Учебная карточка

1. Endpoint <code>getNextEntry</code> выбирает по фильтру категории одну карточку со сроком <code>due_at &lt;= serverNow</code>; если просроченных нет — новую, ещё не появлявшуюся карточку.
2. Клиент раскрывает ответ. До раскрытия нельзя отправлять самооценку.
3. Кнопка «Запомнил» или «Повторить» отправляет entry ID, выбранную оценку и <code>expectedRevision</code>.
4. Endpoint заново проверяет ID по серверному каталогу, вычисляет срок на сервере и одной SQLite UPSERT-командой обновляет запись, если revision ещё совпадает.
5. При конфликте revision сервер возвращает EndpointError с параметром <code>{ code: "REVISION_CONFLICT" }</code>; клиент перечитывает состояние и не увеличивает счётчики второй раз. При отсутствии новых/срочных карточек интерфейс показывает следующее время повторения.

### Удаление

Раздел прогресса имеет действие «Удалить мой прогресс» с подтверждением в интерфейсе. Endpoint использует ID из проверенного <code>ctx.initData.user.id</code>, удаляет только строки этого ID и отвечает успехом только после завершения удаления. Операция повторяемая: повторный вызов после частичного сбоя должен безопасно завершать удаление.

## 5. Предлагаемая модель данных SQLite

Одна строка на сочетание Telegram account и учебного entry ID, максимум 150 строк на пользователя:

~~~js
export const userProgress = table('user_progress', {
  userId: integer('user_id').notNull(),
  entryId: text('entry_id').notNull(),
  correctStreak: integer('correct_streak').notNull().default(0),
  reviewCount: integer('review_count').notNull().default(0),
  againCount: integer('again_count').notNull().default(0),
  lastResult: text('last_result'),
  lastReviewedAt: integer('last_reviewed_at'),
  dueAt: integer('due_at').notNull(),
  revision: integer('revision').notNull().default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (t) => ({
  userEntry: unique('uq_progress_user_entry').on(t.userId, t.entryId),
  due: index('idx_progress_user_due').on(t.userId, t.dueAt),
}));
~~~

Для production-схемы добавить проверенные CHECK constraints для неотрицательных счётчиков, <code>correct_streak</code> в диапазоне 0–5, <code>last_result</code> только <code>remembered</code>/<code>again</code>, допустимого состояния и revision. Foreign key не объявлять. <code>userId</code> всегда из проверенного контекста; <code>entryId</code> должен принадлежать текущему каталогу.

Удаление аккаунтного прогресса можно реализовать одной таблицей. Если позднее появятся пользовательские настройки в отдельной таблице, удалить все связанные строки идемпотентно, не полагаясь на cascade.

### Версионирование и конкурентные записи

- <code>revision</code> начинается с 1 после первой записи и увеличивается при каждом принятом рейтинге.
- Клиент передаёт revision, полученный вместе с прогрессом. Сервер использует SQLite <code>INSERT ... ON CONFLICT ... DO UPDATE ... WHERE current.revision = expectedRevision RETURNING ...</code> либо эквивалентную одну атомарную команду из подтверждённого SDK.
- Запись с устаревшей revision не меняет counters и возвращает EndpointError с <code>parameters.code = "REVISION_CONFLICT"</code>. Повтор старого запроса не начисляет повторный результат.
- Не полагаться на неописанные SDK транзакции или многокомандную атомарность. Если SDK/SQLite binding не поддерживает проверенную UPSERT-команду с условием, перед реализацией пересмотреть контракт, а не заменять его уязвимым read-modify-write.
- Время вычисляет сервер в Unix seconds; клиент не может задавать <code>due_at</code>, счётчики или Telegram ID.

## 6. Предлагаемый SRS v1

SRS v1 утверждён владельцем:

| Самооценка | Новая серия | Интервал |
| --- | ---: | ---: |
| Повторить | 0 | 10 минут |
| Запомнил | 1 | 1 день |
| Запомнил | 2 | 3 дня |
| Запомнил | 3 | 7 дней |
| Запомнил | 4 | 14 дней |
| Запомнил | 5 и выше | 30 дней максимум |

«Повторить» сбрасывает серию; успешная оценка увеличивает её до максимума 5. Это самооценка, не объективная проверка знания. Тексты кнопок, интервалы, часовой пояс и отношение due/new владелец должен принять до активации. В MVP нет уведомления в Telegram; карточки показываются при следующем открытии приложения.

## 7. Serverless API contract

Все endpoint inputs — plain JSON objects. В них нет поля userId, Telegram ID, произвольного SQL, пути файла или расписания.

| Endpoint | Input | Result |
| --- | --- | --- |
| <code>getProgress</code> | <code>{}</code> | aggregate summary и до 150 записей текущего пользователя: entry ID, stage, counters, dueAt и revision; для новой карточки API сообщает revision 0 |
| <code>getNextEntry</code> | <code>{ category?: allowedCategory }</code> | <code>{ entryId, reason: "due" \| "new" }</code> или отсутствие доступной карточки с ближайшим dueAt |
| <code>saveReview</code> | <code>{ entryId, result: "remembered" \| "again", expectedRevision }</code> | обновлённая progress row и новая revision; конфликт возвращается с <code>code: "REVISION_CONFLICT"</code> |
| <code>deleteProgress</code> | <code>{}</code> | число удалённых строк; удаляет только текущий Telegram ID |

На границе endpoint проверять форму input, пределы строки/чисел, разрешённый category, наличие entry ID в generated server catalog projection и допустимую revision. Генератор projection должен брать данные из starter-v1.json; CI проверяет точное соответствие и не допускает ручной второй каталог.

Сервер может возвращать только нужные поля. Не включать имя/username в DTO. Публичный payload остаётся статическим; динамический прогресс идёт только через Telegram Serverless endpoint.

## 8. Устойчивость, privacy и безопасность

- Не использовать initDataUnsafe как доказательство личности и не реализовывать в клиенте собственную авторизацию. Брать <code>ctx.initData.user.id</code>; отклонять context без user.
- Не верить category, entry ID, action, revision, score, due time или user ID без server validation. Ограничить endpoint input и количество запросов разумным доменным лимитом.
- Прогресс пользователя изолировать условием <code>user_id = ctx.initData.user.id</code> в каждом select/update/delete.
- Не писать в логи initData, Telegram ID, карточные ответы, пользовательские тексты или полные объекты контекста. Ошибки клиенту возвращать только стабильные коды, подробности оставлять без личных данных.
- SQLite — authoritative source для Telegram-пользователя. DeviceStorage/CloudStorage могут хранить только клиентский cache/настройку после feature detection, не принимать решения о владельце данных.
- В privacy тексте до публикации объяснить хранение Telegram numeric ID и минимального прогресса, срок хранения и способ удаления. Предлагаемая политика: хранить до запроса пользователя удалить; добавить кнопку в Mini App и ясную инструкцию в <code>/help</code>.
- При отсутствии Telegram/API соединения не подтверждать незаписанный результат. Показать local-only режим или cache как устаревший; в MVP не делать невидимую offline очередь.

## 9. Тесты и критерии приёмки

Тесты размещать вне <code>tgcloud/</code> и запускать через <code>npm run check</code>. Не запускать <code>tgcloud run</code> в обычном тестовом цикле: CLI исполняет код с настоящей платформенной БД и Bot API.

1. Контрактная validation покрывает пустые/неверные inputs, неизвестный entry ID, недопустимую category и отсутствие <code>ctx.initData.user</code>.
2. Unit tests SRS проверяют каждую границу интервала, сброс серии, clamp 5 и server-side timestamps.
3. Изоляция подтверждена: попытка прочитать или изменить данные другого пользователя невозможна даже при подмене client input.
4. Гонки и повторный запрос не удваивают counters: stale revision получает конфликт, успешная запись увеличивает revision ровно на 1.
5. Smoke tests покрывают первую запись, due card, новую карточку, пустой due queue, удаление и повторное удаление.
6. Browser QA проверяет Telegram endpoint mock, незалогиненный браузерный fallback, loading/error/conflict state, disable controls до reveal, подтверждение удаления и отсутствие horizontal overflow.
7. Runtime-module validator подтверждает поддерживаемые каталоги, только разрешённые sdk/relative imports и отсутствие тестов в <code>tgcloud/</code>.
8. <code>npm run check</code> и GitHub Actions Push/PR CI проходят на точном PR HEAD; локальная payload validation подтверждает заявленный состав.
9. Схема проходит безопасный static validation. Любой remote migration требует отдельной проверки точного Bot/App ID и явного разрешения владельца. Реальный Bot API, webhook, БД и Mini App не трогаются в рамках локальной приёмки.

Task 003 принимается независимым Review по exact HEAD, тестам, API/auth/privacy, storage model и migration plan. Merge, migration, push, release, deploy и публикация — отдельные решения.

## 10. Решения, нужные для активации

1. Принять или скорректировать две кнопки самооценки и таблицу SRS intervals.
2. Подтвердить режим браузерного fallback и текст privacy/deletion.
3. Подтвердить проверенный Bot/App ID и staging strategy для более позднего device QA.
4. Отдельно решить, понадобятся ли пользовательские напоминания; они не входят в MVP.
5. Активировать Task 003 после итоговой приёмки и разрешённого завершения PR #2.

До этих решений задание остаётся спецификацией без реализации.

## Решение активации

Владелец разрешил Merge PR #2, закрытие Task 002, принял SRS v1 и активировал Task 003 с замечаниями Review. Базовый merge commit: `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`.

Обязательные поправки: INSERT только при expectedRevision=0 и отсутствии строки; защита delete/recreate от ABA и поздних запросов через generation/epoch либо эквивалент с атомарной проверкой; тесты concurrent first insert и stale after delete/recreate. Разграничить SRS MVP и Task 004. Проверить официальные SDK/API до реализации. Bot/App ID требуется перед remote QA, не блокирует локальную разработку. Browser fallback и privacy — проектные предложения, не считать отдельно утверждёнными. Анимационные gates сохранить. Этот раздел имеет приоритет над прежними условиями активации.
