# Импорт статических иллюстраций B06 v2

**Статус:** B06 v2 импортирована; post-import Review ACCEPT и CI завершены успешно. Итог зафиксирован ниже.

- Ветка: `task/002-content-production`
- Исходный PR HEAD: `c9fbe0dafc9bc213d9aef069039e567cb224136b`
- Независимый Review: ACCEPT 10/10 на candidate HEAD `46d215e877677c87e78e18f848bbc242b6b69e02`
- Решение владельца: зарегистрировано `2026-12-17T16:31:23.084Z` UTC; точные SHA и размеры — в [B06_OWNER_DECISION.md](../../docs/content/B06_OWNER_DECISION.md)
- Изменённые производственные пути: `app/public/assets/vocabulary/ew-0051.webp`–`ew-0060.webp`
- После импорта: 66 approved / 84 planned из 150 записей; прежние 56 approved строк не изменены. Animation manifest и две анимации не менялись.

## Побайтная сверка

Повторно загружены файлы из GitHub на исходной ревизии ветки. SHA-256 вычислены по бинарным байтам и совпали с manifest независимого Review и утверждением владельца.

| ID | SHA-256 WebP | Размер, байт |
| --- | --- | ---: |
| ew-0051 | `d1dfd64144277bce5418ef6f4a0b22d5d635ee4aa06a78b5c1c40b59bc2f0e4a` | 11848 |
| ew-0052 | `3a636569776e6dec388300acde5a41423a4a8cf796b7e3630f6304cd22d8fe3f` | 16346 |
| ew-0053 | `9c4b09e7cc953f59f6b82b4e2a21181341c51ecae1c0dd17febb6dd6b2a47a98` | 14028 |
| ew-0054 | `083418c0a67c075af6a46f0835ac94f019ee8599aaff4d89831f8fc63c51183b` | 19412 |
| ew-0055 | `7a18104ac30dace64afdc9be3bcbc7054e259e9d0425b147fdd8b02415cc5a54` | 19992 |
| ew-0056 | `60be8da68cb9358ca1b238d7a33120821c843671f6c41fac673cc41689b98532` | 14398 |
| ew-0057 | `803ff08fc32488fe996cd2ebd8665cd611e2d7dabbe582f90a875de9ff3e96af` | 13306 |
| ew-0058 | `87272da7151049ff9e5580de7dbacc184738107025ca38f065a2adcbec879cb2` | 15914 |
| ew-0059 | `b2654e8ac43c7599e68217e940367f370585379798ff89628fe7a872676dc373` | 18108 |
| ew-0060 | `119b9dc02cfbdac7a5a4da6db37c337ffee0d8948085c2938e94474581c3d8ba` | 18930 |

## Способ выполнения и границы проверки

В текущем рабочем окружении отсутствует checkout EnglishWords, поэтому `npm run assets:batch:import -- --batch B06 --revision 2 --ids ew-0051,ew-0052,ew-0053,ew-0054,ew-0055,ew-0056,ew-0057,ew-0058,ew-0059,ew-0060` локально **не запускался**. Изменения подготовлены через GitHub Git Trees API из загруженных и побайтно сверенных WebP: бинарные файлы скопированы в production-пути, а статические строки и provenance заполнены в формате, который формирует `scripts/import-approved-batch-assets.mjs`. Это зафиксировано отдельно и не выдаётся за запуск локального скрипта.

Окончательная проверка — CI на импортной ревизии: content validation, полный тестовый набор и Browser QA. После успешных проверок требуется отдельный post-import Review ChatGPT. До его принятия B07 не активировать. PR #2 остаётся draft; merge, release, deploy и публикация в Telegram не выполнялись.


## Первичный CI и синхронизация baseline

PR CI run [50102608042](https://github.com/dvpot/EnglishWords/actions/runs/50102608042) завершился ошибкой: 99/105 тестов прошли, 6 упали, поскольку анимационные pilot/candidate manifests и тестовые ожидания по-прежнему закрепляли предыдущий production baseline 56 approved / 94 planned. Ошибки не связаны с SHA или декодированием добавленных WebP. С baseline `assets-v1.json` синхронизированы `data/content/animations-v1.json`, `assets/animation-pilot/002c-b/v1/candidate-index.json` и `assets/animation-pilot/v2/manifest.json`; проверки количества в тестах теперь читают соответствующие значения из версии baseline в manifest вместо старых констант. Бинарные animation resources и правила playback не менялись. Исправление ждёт повторного CI.


## Повторный CI: schemas и валидаторы

PR run [50103411076](https://github.com/dvpot/EnglishWords/actions/runs/50103411076) подтвердил, что первый baseline-fix оставил константы 56/94 в JSON Schemas и двух валидаторах. Чтобы следующий production batch не требовал менять validation code, static SHA/counts теперь задаются в связанных manifest/index и сверяются с фактическим `assets-v1.json`; schemas принимают SHA-256 и целые неотрицательные счётчики, а валидаторы сравнивают связанный baseline с реальным manifest без глобального требования ровно 56/94. Генератор animation v2 также вычисляет счётчики из текущего production manifest. В самих animation resources, posters и playback данных изменений нет. Следующий CI проверит исправление на всей цепочке.


## Оставшаяся тестовая константа

PR CI run [50104223481](https://github.com/dvpot/EnglishWords/actions/runs/50104223481) прошёл 104/105 тестов. В v2-проверке `tests/animation-pilot-manifest.test.mjs` оставалась одна прямая ожидаемая величина `56`; заменена на `manifestV2.baseline.approvedStaticCount`. Других ошибок в test suite на этом запуске не было. Новая CI-проверка выполняется на следующем commit.

## Финальная проверка и post-import Review (17.12.2026 UTC)

Точный Review head — `728051763b85a97dcac142bcb6e280f94c7a04b6`, base `main` — `4d507c6bce5b8cd93a6b0cce0f3d032ea6381602`. Все десять production WebP повторно загружены из GitHub и локально пересчитаны SHA-256; точные хэши и размеры совпали с решением владельца и manifest. `assets-v1.json` содержит 150 строк: 66 approved / 84 planned. Сравнение с pre-import `c9fbe0dafc9bc213d9aef069039e567cb224136b` подтвердило полную неизменность прежних 56 approved строк. Две animation entries не изменились; обновлена только static-manifest hash reference.

GitHub Actions завершился успешно на точном head:
- Push CI #214 — run [50104596555](https://github.com/dvpot/EnglishWords/actions/runs/50104596555)
- PR CI #215 — run [50104614584](https://github.com/dvpot/EnglishWords/actions/runs/50104614584)

В логах: 105/105 тестов, content validation — 150 записей, 150 статических строк и 2 утверждённые анимации; animation QA v1/v2 без ошибок; Browser QA — 10 проверок и 126 мобильных samples. Независимый post-import Review: [002b-b06-v2-import-review.md](../reviews/002b-b06-v2-import-review.md), итог ACCEPT.

Ограничение остаётся: штатная команда локального importer не запускалась, поскольку в окружении отсутствовал checkout репозитория. Импорт через GitHub Git Trees API раскрыт выше; итоговое состояние проверено байтовой SHA-256 сверкой и CI. B06 v2 закрыта, B07 активирована: [задание](../tasks/002b-b07-nature-animals.md), [отчёт активации](002b-b07-activation.md). PR #2 draft; merge/release/deploy/Telegram публикация не выполнялись.
