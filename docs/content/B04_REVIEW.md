# B04 — повседневные предметы: пакет независимого Review

Независимый [ChatGPT Review](../../codex/reviews/002-b04-review.md) принят; все 9 утверждены владельцем по конкретным SHA ([решение](B04_OWNER_DECISION.md)). Импорт ещё не выполнен. Пакет содержит 9/9 кандидатов по [спецификации B04](B04_EVERYDAY.md). Все три файла каждого кандидата — source PNG, master PNG и review WebP — находятся в assets/batches/B04/v1/ вне app/public. Использованы утверждённый пилотный book ew-0033 и утверждённые B02 lamp ew-0020 и chair ew-0016 только как стилевые образцы.

Промпты, output IDs генератора, SHA-256, размеры, provenance и QA записаны в [manifest B04](../../assets/batches/B04/v1/manifest.json). Технические проверки выполняются существующим P03 preflight и npm run check.

| ID | Слово | Кандидат WebP | SHA-256 WebP | Исходник / мастер |
| --- | --- | --- | --- | --- |
| ew-0031 | phone — телефон | <a href="../../assets/batches/B04/v1/review-webp/ew-0031.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0031.webp" width="128" alt="ew-0031 phone"></a> | aff8296f5fc9c2dfab668ecfdc5700ec46fca5f95be3bd176fdfd736114c21d6 | [source](../../assets/batches/B04/v1/source/ew-0031.png) · [master](../../assets/batches/B04/v1/master/ew-0031.png) |
| ew-0032 | key — ключ | <a href="../../assets/batches/B04/v1/review-webp/ew-0032.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0032.webp" width="128" alt="ew-0032 key"></a> | cd3683e1d2a46010eb2fd1d06413600d3fd0852ef3e95c466925e41d4751ebc2 | [source](../../assets/batches/B04/v1/source/ew-0032.png) · [master](../../assets/batches/B04/v1/master/ew-0032.png) |
| ew-0034 | bag — сумка | <a href="../../assets/batches/B04/v1/review-webp/ew-0034.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0034.webp" width="128" alt="ew-0034 bag"></a> | 7a7fdfe7a7f790eb8968bedafd274dfa42c16a5ea7ee92f306ec7058179597b8 | [source](../../assets/batches/B04/v1/source/ew-0034.png) · [master](../../assets/batches/B04/v1/master/ew-0034.png) |
| ew-0035 | pen — ручка | <a href="../../assets/batches/B04/v1/review-webp/ew-0035.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0035.webp" width="128" alt="ew-0035 pen"></a> | 6e5a1945dbb99c69c116ef8c4c64f8aa08405ab78a6d740d880a3ef5194243b3 | [source](../../assets/batches/B04/v1/source/ew-0035.png) · [master](../../assets/batches/B04/v1/master/ew-0035.png) |
| ew-0036 | cup — чашка | <a href="../../assets/batches/B04/v1/review-webp/ew-0036.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0036.webp" width="128" alt="ew-0036 cup"></a> | 008dc94ee10fbe04a6659cb713afde4e498b959aff1cc13cef0af1c372c868aa | [source](../../assets/batches/B04/v1/source/ew-0036.png) · [master](../../assets/batches/B04/v1/master/ew-0036.png) |
| ew-0037 | shoe — туфля | <a href="../../assets/batches/B04/v1/review-webp/ew-0037.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0037.webp" width="128" alt="ew-0037 shoe"></a> | 8e2630852321806bad9a68dd7a306304fa0fcb9eb6581ef41456d82b66367cca | [source](../../assets/batches/B04/v1/source/ew-0037.png) · [master](../../assets/batches/B04/v1/master/ew-0037.png) |
| ew-0038 | shirt — рубашка | <a href="../../assets/batches/B04/v1/review-webp/ew-0038.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0038.webp" width="128" alt="ew-0038 shirt"></a> | 6c7bc59068535a4d86657d06bf30aaf5b578b54e53b8a0686af0e4de625a3222 | [source](../../assets/batches/B04/v1/source/ew-0038.png) · [master](../../assets/batches/B04/v1/master/ew-0038.png) |
| ew-0039 | money — деньги | <a href="../../assets/batches/B04/v1/review-webp/ew-0039.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0039.webp" width="128" alt="ew-0039 money"></a> | 6a534c85c7812250a6930709554ffe5a313de22c467d4120c326fe66caae8ed3 | [source](../../assets/batches/B04/v1/source/ew-0039.png) · [master](../../assets/batches/B04/v1/master/ew-0039.png) |
| ew-0040 | clock — часы | <a href="../../assets/batches/B04/v1/review-webp/ew-0040.webp"><img src="../../assets/batches/B04/v1/review-webp/ew-0040.webp" width="128" alt="ew-0040 clock"></a> | 9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b | [source](../../assets/batches/B04/v1/source/ew-0040.png) · [master](../../assets/batches/B04/v1/master/ew-0040.png) |

## Результаты визуальной проверки

- phone: один смартфон, пустой тёмно-синий экран, без иконок и надписей.
- key: один металлический ключ; круглое отверстие и зубцы читаются.
- bag: одна повседневная сумка с закрытым клапаном и видимым плечевым ремнём.
- pen: шариковая ручка с пластиковым корпусом, клипом, кнопкой и коротким металлическим наконечником; дерева и графита нет.
- cup: одна пустая непрозрачная керамическая чашка с ручкой и открытым ободком; не похожа на стакан воды.
- shoe: одна закрытая низкая повседневная туфля, пара не показана.
- shirt: синяя рубашка с воротником, планкой пуговиц и рукавами; отличается от футболки и другой одежды.
- money: условные пустые банкноты и монеты без текста, цифр, портретов, символов или реквизитов реальной валюты.
- clock: круглый аналоговый циферблат, двенадцать делений и две стрелки; цифр нет.

## Техническая проверка файлов

- Для всех 9 ID сохранены отдельные исходники PNG 1254 × 1254, мастера PNG 1024 × 1024 и WebP 512 × 512.
- Использован существующий pipeline prepare-batch-image.mjs: Chromium canvas sRGB, качественное масштабирование, краевой flood fill только связанного с границей фона в пределах ±12 каналов к #F7F8FA, затем WebP quality 0.82.
- Все WebP декодируются, непрозрачны и не содержат ICC/EXIF/XMP. Размеры — 7 062–14 062 байта; каждый файл ниже жёсткого предела 100 KiB. Они ниже ориентира 25–70 KiB; размер не увеличивался искусственно.
- Четыре угловые пробы каждого WebP соответствуют #F7F8FA с максимальным отклонением не более 2 RGB; разброс между углами 0–2 уровня по каналу; у key, cup и clock одна проба отличается на 2 уровня по синему каналу.
- SHA-256 всех 27 файлов уникальны и совпадают с manifest. Светлые поверхности и тонкие контуры визуально проверены после flood fill при размере 512 × 512.
- Первая генерация ew-0035 ошибочно получилась карандашом и была отброшена; в пакет включена отдельная повторная генерация шариковой ручки. Отброшенный вариант не включён в репозиторий и production assets.

## Пункты для независимого Review

1. Для каждого кандидата оценить соответствие лемме, brief, Visual Style v1, композицию и отсутствие лишних объектов.
2. Проверить читаемость при 512 × 512, размеры и контраст светлых поверхностей, тонкие контуры после flood fill.
3. Особо проверить различимость cup/water glass, shirt/других видов одежды и pen/pencil.
4. Сверить source, master, WebP, output IDs, фактические prompts, референсы и SHA-256 с manifest и этим Review.
5. Для каждого WebP SHA дать рекомендацию accept, revise или reject с конкретными замечаниями.

Все 9 WebP утверждены владельцем по конкретным SHA. Независимый Review принят; ownerReview у каждого кандидата approved. Текущий шаг — импорт существующим batch importer, проверки, CI и Review. До импорта production manifest остаётся 37 approved / 113 planned.

## Текущее состояние после импорта

Все девять WebP импортированы существующим batch importer по утверждённым SHA. Dry-run проверил все 9 кандидатов, первый запуск добавил 9 файлов, повторный запуск подтвердил идемпотентность: все 9 вернулись как alreadyImported. Production manifest и app/public/assets/vocabulary содержат 46 approved WebP / 104 planned; SHA всех прежних 37 WebP совпадают с исходным состоянием.

Локальный npm run check прошёл: 88/88 тестов, content validation 150/150, baseline 82/82 и Browser QA. npm run validate:release ожидаемо заблокирован 312 ошибками для 104 оставшихся planned ресурсов. GitHub Actions прошли и на импортном коммите ([push CI #113](https://github.com/dvpot/EnglishWords/actions/runs/49755463602), [PR CI #114](https://github.com/dvpot/EnglishWords/actions/runs/49755471086)), и на итоговом head отчёта ([push CI #115](https://github.com/dvpot/EnglishWords/actions/runs/49756017031), [PR CI #116](https://github.com/dvpot/EnglishWords/actions/runs/49756029596)). Независимый ChatGPT Review импорта запрошен в [PR #2](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7764480604) и ожидает приёмки. B05 только после приёмки Review. PR #2 остаётся draft; merge, release и публикация в Telegram не выполняются.
