# Отчёт Task 001 — основа Serverless

Дата: 14.12.2026
Ветка: `redesign/serverless-foundation`
Base: `cebb699bf9d2b645022f5f413a09e6e8bf9ac53b`
Коммит реализации: `f27b9161c9e968e4de9a524d99d336b28b7f0c5d`
Pull request: [#1](https://github.com/dvpot/EnglishWords/pull/1)

## Результат первоначальной реализации — `f27b9161c9e968e4de9a524d99d336b28b7f0c5d`

Первоначальная реализация подключила каталог `starter-v1` из 150 записей и manifest из 150 строк. Старый каталог из 82 записей оставлен историческим fixture; 44 исходных image blobs сохранены в закреплённой истории Git, но legacy JPEG отсутствуют в новом static payload. Для плановых ресурсов отображается нейтральная заглушка; браузер не запрашивает отсутствующие файлы.

Валидация каталога и ресурсов проверяет схемы, стабильные ID, распределение категорий/POS, уникальные значения, безопасные пути, взаимно-однозначное сопоставление ресурсов, формат/размер/байты/SHA и provenance проверки. Все 150 записей — draft с `null` IPA; все 150 строк manifest — planned. Release gate отклоняет эти состояния и требует reviewed-контент, а также реальные approved assets. Draft build пишет только в `dist-draft/`; только успешная release-сборка может записать в настроенную Telegram папку `dist/`.

## Совместимость инструментов и платформы

- Node.js 26.15.0 LTS; npm 11.21.3.
- Vite 8.4.3; Ajv 8.20.0; `@tgcloud/cli` 0.3.0; Playwright 1.66.0.
- Проверен официальный scaffold `@tgcloud/create-bot` 0.1.1; SDK reference сохранён в `docs/tgcloud-sdk.md`.
- Точные версии прямых зависимостей и npm lockfile закоммичены. CI закрепляет checkout и setup-node через проверенные action commit SHA и берёт Node из `.nvmrc`.
- `tgcloud.jsonc` указывает на `dist`; `/start` handler использует только документированный модуль SDK. Offline CLI help/config checks прошли. CLI сообщает, что checkout не связан с приложением и snapshot отсутствует.

## Проверки

- `npm ci` — успешно с закоммиченным lockfile; уязвимостей по результатам команды — ноль.
- `npm test` — 14/14 тестов прошли.
- `npm run check` — прошёл: tests, draft content/asset validation, проверка baseline, воспроизводимого payload и Playwright browser QA.
- Draft validation — 150 записей каталога и 150 строк assets; всё корректно draft/planned, IPA не выдумана.
- Проверка baseline — 82/82 записей и 44/44 исходных image blobs учтены по закреплённой базе.
- Draft build — `npm run build` сформировал три static files в `dist-draft/`. Две сборки совпали, SHA-256 проверенных файлов payload: `dc7f4744b2576afae970b00dfda00b5b61699e13d3e7e9b05b23b503b0ba1ee2`.
- Browser QA — прошли mocks речи и Telegram, раскрытие карточки, выбор EN/RU речи, отсутствие немедленного повтора, отсутствие запросов planned images и мобильный viewport 390px.
- Release gate — `npm run build:release` ожидаемо завершился с ненулевым кодом, так как нет редакционной проверки/IPA и approved image files. `dist/` не создан.
- Offline platform checks — `npx tgcloud --help` и `npx tgcloud status` прошли; ссылка на приложение и удалённый snapshot отсутствовали.
- GitHub Actions — [CI run #2](https://github.com/dvpot/EnglishWords/actions/runs/49283816491) успешно завершился на implementation commit.
- `git diff --check` — прошёл.

## Блокировки и состояние развёртывания

Task 002 должен предоставить проверенную IPA и редакционные evidence для каждой записи, создать/утвердить 150 новых иллюстраций и внести соответствующие metadata в manifest. Пока все эти условия не выполнены, production release build остаётся заблокирован. В рамках Task 001 не генерировались изображения, не расширялись learning modes, не запрашивались credentials, не проводилась live-инвентаризация Telegram, deployment или merge. ID Telegram-приложения не проверен, live-операций не было.

Исправления ниже отвечают на independent review. Локальный незакоммиченный каталог `.codex/` существовал заранее; оставлен без изменений и не входит в PR.

## Исправления по независимому review R001–R004 — 14.12.2026

Источник review: [независимое review Task 001](../reviews/001-serverless-foundation-review.md), проверенный head `5b4b000c551b2b75a2c076d4d0a08d5c5fa198c2`. Коммит исправлений: [`67744cbd0c140026c27adfdcaa6ceaed37c7d49a`](https://github.com/dvpot/EnglishWords/commit/67744cbd0c140026c27adfdcaa6ceaed37c7d49a).

- **R001 — эволюционирующий контент в QA.** Live validation tests выводят счётчики состояния из текущего каталога/manifest. Отдельная baseline стартового набора защищает 150 ID, соответствие ID → lemma/POS, порядок, количество категорий/POS и числительных. Синтетические состояния all-draft, mixed и fully reviewed проверяются независимо. Browser QA использует зафиксированный fixture с approved и planned ресурсами, успешными и ошибочными image request, устаревшим error callback, Enter/Space, Telegram и только браузерной средой.
- **R002 — полное декодирование WebP.** Валидация проверяет границы RIFF/chunk, отклоняет анимацию и требует ровно один кадр, затем закреплённый Playwright 1.66.0 Chromium 160.0.8195.19 (revision 1259) декодирует пиксели и проверяет размер 512 × 512. Тесты генерируют реальные детерминированные WebP-fixtures во временном проекте, отображают один в Chromium, отклоняют анимацию/несколько кадров и 26-байтный fixture только с заголовком после декодирования пикселей.
- **R003 — release fail-closed.** `npm run build:release` очищает `dist/` и `.release-staging/`, валидирует и собирает только в `.release-staging/`, проверяет точный payload, затем переносит результат в `dist/`. Integration tests предварительно создают sentinel в `dist/` и проверяют ошибки content validation, Vite compilation и payload verification; в каждом случае `dist/` и staging-каталог отсутствуют. Полностью reviewed синтетический fixture успешно публикует только ожидаемый payload. Draft build остаётся в `dist-draft/`.
- **R004 — стабильные ID.** Общая валидация проверяет формат и уникальность ID без привязки к индексу массива. Точные дубликаты определяются нормализованной тройкой lemma + часть речи + русский meaning; переставленные записи и разные леммы с одним переводом проходят. Повторные ID и точные дубликаты sense-кортежа отклоняются. Membership/count/order checks стартового набора находятся в отдельной regression baseline.

### Проверки исправлений

- `npm run check` — прошёл; 21/21 тест, текущая валидация контента, baseline 82/82 и 44/44, две совпадающие draft-сборки (SHA-256 `dc7f4744b2576afae970b00dfda00b5b61699e13d3e7e9b05b23b503b0ba1ee2`) и детерминированный browser QA.
- `npm run build:release` на реальном draft-каталоге — ожидаемо завершился с кодом 1 из-за draft-записей, пустой IPA/evidence и planned assets. `dist/` отсутствовал до и после команды; `.release-staging/` также не остался.
- GitHub Actions — [PR CI run #8](https://github.com/dvpot/EnglishWords/actions/runs/49293622775) и [push CI run #7](https://github.com/dvpot/EnglishWords/actions/runs/49293612630) прошли на remediation commit `67744cbd0c140026c27adfdcaa6ceaed37c7d49a`.
- Production catalog/manifest, иллюстрации и approved statuses не менялись. Не было deploy, merge или live Telegram-операций.

R005 остаётся gate Task 002: реальные редакционные/source evidence и проверенная IPA для каждой записи, а также просмотренные production-иллюстрации. Исправления Task 001 готовы к повторному ChatGPT Review. Task 002 неактивен до принятия Task 001.
