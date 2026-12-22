# Проект спецификации Task 005 — staging и реальные Telegram-клиенты

**Статус:** черновик для последующей активации. Task 005 не начат; внешняя среда не выбрана и ни одна команда staging не разрешена этим документом.

## Цель

Проверить EnglishWords на согласованной staging-конфигурации Telegram и физических клиентах после закрытия локального scope Task 004. Проверки должны подтвердить Mini App identity, lifecycle анимаций, клавиатуру и safe areas, доступность речи, изоляцию прогресса и понятность privacy disclosure. Staging acceptance не разрешает production deployment или publication.

## Условия активации

До начала владелец подтверждает в Task 005 review:

- Bot ID, bot username, Mini App/App ID, целевую Telegram organization и staging URL.
- Staging-окружение и его отличия от production; удостовериться, что проверка не пишет в production DB и не меняет production webhook.
- Выделенные тестовые Telegram accounts, ожидаемое поведение account-switch и очистки тестовых записей.
- Поддерживаемые физические устройства, OS и Telegram client versions, включая iOS и Android, а также доступность браузерной среды.
- Privacy/retention assumptions для staging данных и ответственного за удаление тестовых данных.
- Отдельное разрешение на каждое действие, которое может изменить удалённую среду: `tgcloud push`, `tgcloud migrate`, `tgcloud run`, webhook changes. Разрешение на одно действие не подразумевает остальные.
- План отката для runtime/static files, конфигурации и schema, если отдельная migration будет разрешена.

Без подтверждённых Bot/App identity и изолированной staging среды работу не начинать.

## Предлагаемый scope

### A. Target identity и read-only preflight

- Сверить Bot/App ID, bot username, Main Mini App URL, branch/commit и все target environments.
- Проверить планируемые static payload bytes и состояние миграций без записи в удалённые системы.
- Подтвердить, что тестовые users и прогресс изолированы от production; зафиксировать ожидаемый rollback.

### B. Физические клиенты

- Android и iOS Telegram WebView: поддерживаемые версии Telegram/OS, portrait/landscape, short viewport, safe-area insets и native keyboard.
- Учебные режимы: EN→RU, RU→EN, quiz reveal, SRS rating и summary refresh; answer privacy до reveal.
- SVG/WebP lifecycle: hidden/inactive page, Telegram deactivate/reactivate, reduced motion, global disable, Stop, manual Replay; не допускать autoresume.
- Проверить selection variant по CSS size × DPR, poster-first переход, frame 1, одноразовое завершение анимации и fallback на poster при ошибке.
- Проверить локальный en-US speech voice и ручной запуск. Не считать системные тестовые записи voice-проигрыванием приложения.

### C. Progress, privacy и account-switch

- Использовать только выделенные тестовые accounts. Не записывать Telegram ID, init data, access tokens или пользовательские записи в Git, CI artifacts, screenshots либо отчёты.
- Проверить revision/generation CAS, повторную отправку rating, cleanup-only retry, account-switch marker и отсутствие browser-only fallback при доступной, но ошибочной Telegram API.
- Проверить privacy notice, реальные retention последствия и процедуру удаления staging test data до теста destructive actions.
- После каждого прогона удалить или оставить тестовые записи согласно заранее утверждённому staging retention plan.

## Gates и порядок

1. **Activation gate:** владелец подтвердил identity, devices, accounts, staging isolation, retention и rollback. Без этого Task 005 остаётся draft.
2. **Static preflight gate:** точный source HEAD, PR CI, `npm run check`, `npm run validate:release` и локальный `npm run build:release` зелёные; payload SHA сохранены в отчёте.
3. **Remote code gate:** только после отдельного разрешения выполнить staging `tgcloud push`; затем подтвердить deployed commit и static payload. Это не production deploy.
4. **Schema gate:** если staging schema требует миграцию, сначала представить миграционный diff и rollback. Remote `tgcloud migrate` выполняется только по отдельному разрешению. Если migration не нужна, зафиксировать это без команды.
5. **Telegram QA gate:** `tgcloud run`, webhook changes и любые Bot API calls выполняются только после отдельных разрешений и на подтверждённых staging accounts. Пройти физическую матрицу и проверить DB isolation.
6. **Review/closure gate:** сохранить проверяемые результаты, точные device/Telegram versions, payload SHA, known gaps и cleanup outcome. Независимый Review принимает Task 005 отдельно.

## Критерии приёмки

- Target identity подтверждена владельцем и совпадает с staging configuration.
- На целевых iOS/Android Telegram clients нет критичных нарушений safe-area, keyboard, reveal privacy или управления учебными режимами.
- Анимации корректно стартуют и останавливаются; скрытый/inactive WebView не запускает движение, возвращение требует ручного Replay.
- Progress CAS и account-switch проходят на отдельных тестовых accounts; browser и Telegram stores не смешиваются.
- Privacy disclosure и staging data cleanup подтверждены; отчёт не содержит личных данных и секретов.
- Все операции, migrations и конфигурационные изменения перечислены с точными разрешениями, CI, SHA и rollback result.

Приёмка Task 005 не означает production privacy sign-off, production Release/Deploy или Telegram publication. Эти действия требуют отдельного задания и разрешений.

## Вне scope

- Production `tgcloud push`, remote migration или запуск на production DB.
- Изменение production webhook, Release, Deploy и Telegram publication.
- Изменение schema/API/SRS, курса на 150 IDs или принятого B11 media без отдельного задания.
- Сбор пользовательской аналитики, retention telemetry или личных данных.
