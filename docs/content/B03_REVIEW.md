# B03 — еда и напитки: пакет независимого Review

Пакет описывает подготовку 9/9 кандидатов по [спецификации](B03_FOOD.md). Независимый [ChatGPT Review](../../codex/reviews/002-b03-review.md) принят; все 9 утверждены владельцем по конкретным SHA ([решение](B03_OWNER_DECISION.md)). На момент подготовки этого пакета импорт ещё не выполнялся; актуальный результат приведён в конце документа. `ew-0025 apple` повторно не создавалась.

Полные фактические prompts, output IDs, референсы, исходники, мастера, WebP, размеры, SHA-256 и технические QA записаны в [manifest B03](../../assets/batches/B03/v1/manifest.json). Source PNG, master PNG и review WebP находятся вне `app/public`.

| ID | Слово | Кандидат WebP | SHA-256 WebP | Исходник / мастер |
| --- | --- | --- | --- | --- |
| ew-0021 | water — вода | <a href="../../assets/batches/B03/v1/review-webp/ew-0021.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0021.webp" width="128" alt="ew-0021 water"></a> | `71a0b64b1282bda7588f6d1bf57c86668223a06a30fb3d8ceab794dfa87c625a` | [source](../../assets/batches/B03/v1/source/ew-0021.png) · [master](../../assets/batches/B03/v1/master/ew-0021.png) |
| ew-0022 | bread — хлеб | <a href="../../assets/batches/B03/v1/review-webp/ew-0022.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0022.webp" width="128" alt="ew-0022 bread"></a> | `69078f89cea9a44e3eaf2626e0578c05398893fd769ddf920f10a98844b8180b` | [source](../../assets/batches/B03/v1/source/ew-0022.png) · [master](../../assets/batches/B03/v1/master/ew-0022.png) |
| ew-0023 | milk — молоко | <a href="../../assets/batches/B03/v1/review-webp/ew-0023.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0023.webp" width="128" alt="ew-0023 milk"></a> | `a93f0e302fd53fd5d978626a521372b63a5823f8b8423dd563f2900ef4aae504` | [source](../../assets/batches/B03/v1/source/ew-0023.png) · [master](../../assets/batches/B03/v1/master/ew-0023.png) |
| ew-0024 | egg — яйцо | <a href="../../assets/batches/B03/v1/review-webp/ew-0024.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0024.webp" width="128" alt="ew-0024 egg"></a> | `d310fd380dfd2b504576e215fe3386f1e0570f46042633ea94d26217c551da4a` | [source](../../assets/batches/B03/v1/source/ew-0024.png) · [master](../../assets/batches/B03/v1/master/ew-0024.png) |
| ew-0026 | banana — банан | <a href="../../assets/batches/B03/v1/review-webp/ew-0026.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0026.webp" width="128" alt="ew-0026 banana"></a> | `ced9c619fac31a3220dc1c6d1c8413b638f7ffec5182c9958d7b020aef72ed0e` | [source](../../assets/batches/B03/v1/source/ew-0026.png) · [master](../../assets/batches/B03/v1/master/ew-0026.png) |
| ew-0027 | rice — рис | <a href="../../assets/batches/B03/v1/review-webp/ew-0027.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0027.webp" width="128" alt="ew-0027 rice"></a> | `8cb6b6d2c47abec820f771265c64b71f5bf0bdcd234678bb3f794e7f0b7b234a` | [source](../../assets/batches/B03/v1/source/ew-0027.png) · [master](../../assets/batches/B03/v1/master/ew-0027.png) |
| ew-0028 | meat — мясо | <a href="../../assets/batches/B03/v1/review-webp/ew-0028.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0028.webp" width="128" alt="ew-0028 meat"></a> | `e8aaaafb4287f0c8d81122dd840112b24dab15ca5919b9ee651308ab37c07635` | [source](../../assets/batches/B03/v1/source/ew-0028.png) · [master](../../assets/batches/B03/v1/master/ew-0028.png) |
| ew-0029 | fish — рыба | <a href="../../assets/batches/B03/v1/review-webp/ew-0029.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0029.webp" width="128" alt="ew-0029 fish"></a> | `e88f93aa69115bd85c78f97bd60b07dfb76b6fc96560144227632b6114bbca55` | [source](../../assets/batches/B03/v1/source/ew-0029.png) · [master](../../assets/batches/B03/v1/master/ew-0029.png) |
| ew-0030 | soup — суп | <a href="../../assets/batches/B03/v1/review-webp/ew-0030.webp"><img src="../../assets/batches/B03/v1/review-webp/ew-0030.webp" width="128" alt="ew-0030 soup"></a> | `123270cbc768500ff722ef80e0f349acc761ccb1743664c2450364fd9be70d44` | [source](../../assets/batches/B03/v1/source/ew-0030.png) · [master](../../assets/batches/B03/v1/master/ew-0030.png) |

## Результаты предварительной проверки

- Все девять исходников — отдельные PNG 1254 × 1254; pipeline подготовил мастера PNG 1024 × 1024 и review WebP 512 × 512.
- Все WebP декодируются, непрозрачны и не содержат ICC/EXIF/XMP. RIFF содержит только чанки `VP8X` и `VP8 `.
- В каждом файле четыре угловых пробы — RGB `246,248,250`; максимальное отклонение от `#F7F8FA` равно 1, разброс между углами — 0.
- Размеры WebP — 8 938–15 130 байт (8,7–14,8 KiB), все ниже жёсткого предела 100 KiB и ниже ориентировочных 25–70 KiB. Размер не увеличивался искусственно.
- Визуально проверены белые области молока, яйца и риса после flood fill. Вода прозрачная, молоко непрозрачное; у риса различимы зёрна; суп показывает жидкий бульон и пар; приготовленные стейк и филе различимы по форме и палитре.
- Все 27 SHA-256 исходников, мастеров и WebP попарно уникальны. На момент независимого Review кандидаты находились вне `app/public` и не были добавлены в производственный manifest.

## Пункты для независимого Review

1. Соответствие каждой сцены брифу, числу предметов, стилю и отсутствию лишних объектов.
2. Читаемость миниатюр и сохранность белых контуров; особенно milk, egg, rice.
3. Различимость пар water/milk, rice/soup, meat/fish. Иллюстрации не должны становиться единственным основанием ответа в неоднозначном учебном упражнении.
4. Соответствие исходника, мастера и WebP, хешей, метаданных и производственных ограничений.
5. Рекомендация одобрить или запросить изменения отдельно по каждому WebP SHA.

## Локальные проверки подготовки кандидатов до импорта

- **npm run check** — успешно: 84/84 теста; draft validation — 150/150 карточек и 150 проверенных IPA; baseline — 82/82 записей и 44/44 legacy image blobs; две draft-сборки воспроизводимы с payload SHA-256 300740a047a48283487997af53ea008c9abb3b59ebce83ae3a65d3fb1d33750e; Browser QA пройдена.
- Локальная среда: Node.js 24.24.0 / npm 11.21.3; репозиторий закрепляет Node.js 26.15.0 в .nvmrc, он проверяется GitHub Actions.
- Отдельная проверка B03 подтвердила совпадение размеров и SHA всех 27 графических файлов с manifest, уникальность 27 SHA и отсутствие новых файлов в app/public.
- **git diff --check** — успешно.
- **npm run validate:release** ожидаемо завершилась кодом 1 с 366 ошибками для 122 оставшихся плановых ресурсов. Release gate остаётся закрытым.
- На коммите 6bcc215 успешны [push CI #91](https://github.com/dvpot/EnglishWords/actions/runs/49596089514) и [PR CI #92](https://github.com/dvpot/EnglishWords/actions/runs/49596108254), Node.js 26.15.0. [Запрос независимого ChatGPT Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7742913593) размещён в PR #2; результат принят.

## Состояние на этапе решения владельца

На момент утверждения production manifest содержал 28 approved / 122 planned. Владелец утвердил все девять SHA; импорт выполнялся отдельным последующим шагом. B04 — после приёмки импорта B03 и P03. PR #2 остаётся draft; merge, release и публикация в Telegram не выполняются.

## Текущее состояние после импорта и P03 — 16.12.2026

Все девять утверждённых WebP импортированы существующим batch importer; повторный запуск подтвердил идемпотентность. Production manifest содержит 37 `approved` / 113 `planned`. В рамках P03 добавлена проверка реальных кандидатов B01–B03 в тестах `npm run check`, включая pending `independentReview` и `ownerReview`, соответствие production plan, provenance, пути, размеры, SHA и Chromium-декодирование; отдельно проверяются регрессии неправильной категории и отсутствующих размеров, а importer по-прежнему отклоняет импорт до обеих приёмок. Полный локальный `npm run check` прошёл: 88/88 тестов. GitHub Actions [push CI #99](https://github.com/dvpot/EnglishWords/actions/runs/49618673873) и [PR CI #100](https://github.com/dvpot/EnglishWords/actions/runs/49618688078) прошли на Node.js 26.15.0. [Независимый ChatGPT Review импорта/P03 запрошен в PR #2](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7746031829); ожидается результат. B04 — только после приёмки B03/P03.
