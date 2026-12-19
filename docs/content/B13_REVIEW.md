# B13 Numbers — пакет независимого Review

**Статус:** визуальный Review ACCEPT 9/9 на HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`. Фактические SHA-256 пересчитаны воспроизводимым скриптом и сохранены в `assets/batches/B13/v1/qa/sha256-verification.json`; ожидаются окончательный технический Review и отдельное SHA-bound решение владельца. Импорт не выполнялся; production manifest — 132 approved / 18 planned.

## Владелец / контекст

B12 закрыта после post-import Review ACCEPT 9/9; решение владельца и разрешение активировать B13 записано в [PR #2 comment 7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881). B13 исключает утверждённый `ew-0133 three` и готовит остальные числа: `ew-0131`, `ew-0132`, `ew-0134`–`ew-0140`.

## Независимый визуальный Review

ChatGPT принял визуальную серию **ACCEPT 9/9** на HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`; запись владельца — [PR #2 comment 7853576918](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7853576918). Просмотрены фактические галереи Chromium при 160 CSS px и DPR 2/3/4. Подтверждены правильное количество яблок и разделение объектов; программная композиция из утверждённого мотива соответствует заданию. Утверждённый `ew-0133 three` нужно сохранить.

Это визуальное ACCEPT не завершило технический SHA review: в исходном комментарии фактические байты WebP не пересчитывались. Codex выполнил воспроизводимый пересчёт на визуально принятом HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`:

- `npm run assets:b13:record-sha256` записывает результат; `npm run assets:b13:verify-sha256` повторно пересчитывает ресурсы и сверяет результат. Проверка SHA подключена к полному `npm run check`.
- Фактические SHA **27/27** source/master/WebP ресурсов совпали с manifest, provenance и `SHA256SUMS`; девять WebP SHA в галерее совпали с manifest.
- Все **38/38** записей в `SHA256SUMS` подтверждены по байтам. Сверены также утверждённый reference master, static `ew-0133 three` и его SVG-анимация.
- Подробная запись: [sha256-verification.json](../../assets/batches/B13/v1/qa/sha256-verification.json), SHA-256 `01fb20081c2fa088e15998236bfd0ed1cf49c436195056a3b654a1ea41674596`. Сам файл результатов исключён из `SHA256SUMS`, чтобы не создавать самоссылочный хэш; скрипт проверки и manifest включены в список.

Независимый окончательный технический Review и SHA-bound решение владельца ожидаются. До них импорт запрещён.

## Результаты

Все кадры собраны программно из центрального яблока утверждённого `ew-0133`; ImageGen для этой серии не использовался. Для каждого кадра фактические source/master/WebP SHA, параметры раскладки, границы фона и byte count записаны в [manifest](../../assets/batches/B13/v1/manifest.json), [provenance](../../assets/batches/B13/v1/provenance.json) и [SHA256SUMS](../../assets/batches/B13/v1/SHA256SUMS). Все кандидаты 512×512, WebP, opaque; размер каждого меньше 17 KiB.

Точная сегментация decoded WebP нашла нужное число крупных раздельных объектов во всех девяти кадрах. Визуальный просмотр Chromium при 160×160 CSS px и DPR 2/3/4 показал различимые яблоки, упорядоченные ряды и отсутствие соприкосновений. Самый маленький объект (в семи–десяти) занимает около 29×36 CSS px; пары 4/5, 5/6, 6/7, 7/8, 8/9 и 9/10 различаются и числом яблок, и рисунком рядов. Скриншоты и метрики: [DPR 2](../../assets/batches/B13/v1/qa/screenshots/gallery-160css-dpr2.png), [DPR 3](../../assets/batches/B13/v1/qa/screenshots/gallery-160css-dpr3.png), [DPR 4](../../assets/batches/B13/v1/qa/screenshots/gallery-160css-dpr4.png), [проверка количества](../../assets/batches/B13/v1/qa/object-count-results.json), [Browser QA](../../assets/batches/B13/v1/qa/browser-results.json). QA выполнялся в Chromium; физические телефоны и Telegram WebView не проверялись.

## Кандидаты и SHA-256

| ID | Слово | Объектов | WebP SHA-256 | Bytes | Preview |
| --- | --- | ---: | --- | ---: | --- |
| ew-0131 | one | 1 | `0446ea998fdc04c5bf6d5982e1127987d46be64c4c11fe38187afcc93617c494` | 3 878 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0131.webp) |
| ew-0132 | two | 2 | `bf1c95ec20131808d8c17675ce217d9e709e669d7454c81161b940a860061368` | 7 096 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0132.webp) |
| ew-0134 | four | 4 | `8cc7f89c8920b548709fc5452cd3e6b26bed3d5435c82378b30e1e243e2fc399` | 11 646 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0134.webp) |
| ew-0135 | five | 5 | `ca63ef69f70eee3bf66c2abace5b890659d15884667660b81b4ac9a94e1f499c` | 13 258 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0135.webp) |
| ew-0136 | six | 6 | `087449bd929cdcf1aa88f407be1e327fb7a5f96ba0652c311b69f8702548a184` | 15 720 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0136.webp) |
| ew-0137 | seven | 7 | `6cc7d5f22be2ef659f74d1427c7a2576de788c8341201ef4d926f55468ca1dbe` | 13 110 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0137.webp) |
| ew-0138 | eight | 8 | `de7f1d5c31ad7e944a5e24126ddfeca58e5faad28d5c6f6acbfc096e09d42923` | 14 972 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0138.webp) |
| ew-0139 | nine | 9 | `5fa9d969b1d88daae06ec76b6600b131c23ed037a42d7d74f52ce9a9906a5734` | 15 290 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0139.webp) |
| ew-0140 | ten | 10 | `6580b483f9282d87f9f1a920f3afd0f22b6e51feef07afeae1d090c86483e0c3` | 16 836 | [WebP-кандидат](../../assets/batches/B13/v1/review-webp/ew-0140.webp) |

## Галерея

### ew-0131 — one

![ew-0131 one: одно яблоко](../../assets/batches/B13/v1/review-webp/ew-0131.webp)

### ew-0132 — two

![ew-0132 two: два яблока](../../assets/batches/B13/v1/review-webp/ew-0132.webp)

### ew-0134 — four

![ew-0134 four: четыре яблока](../../assets/batches/B13/v1/review-webp/ew-0134.webp)

### ew-0135 — five

![ew-0135 five: пять яблок](../../assets/batches/B13/v1/review-webp/ew-0135.webp)

### ew-0136 — six

![ew-0136 six: шесть яблок](../../assets/batches/B13/v1/review-webp/ew-0136.webp)

### ew-0137 — seven

![ew-0137 seven: семь яблок](../../assets/batches/B13/v1/review-webp/ew-0137.webp)

### ew-0138 — eight

![ew-0138 eight: восемь яблок](../../assets/batches/B13/v1/review-webp/ew-0138.webp)

### ew-0139 — nine

![ew-0139 nine: девять яблок](../../assets/batches/B13/v1/review-webp/ew-0139.webp)

### ew-0140 — ten

![ew-0140 ten: десять яблок](../../assets/batches/B13/v1/review-webp/ew-0140.webp)

## Утверждённый пример, который нужно сохранить

`ew-0133 three` не входит в эту candidate-партию. Его production static SHA — `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e`; утверждённый SVG `assets/animation-pilot/002c-b/v1/ew-0133-three/three-count.svg` и production-копия `app/public/assets/animations/ew-0133-three.svg` имеют SHA `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77`. Файлы не менялись.

## Оценка анимации

Подробный вывод: [B13_ANIMATION_ASSESSMENT.md](B13_ANIMATION_ASSESSMENT.md). Новые анимации не создавались. Это заключение не утверждает будущие animation assets.

## Обязательное решение Review

Проверить девять WebP по exact SHA выше и в галерее, проверить точное число яблок, различимость на малом размере, provenance, ограничения QA и неизменность `ew-0133`. Review привязать к candidate HEAD, указанному в PR #2; при любом изменении файла/HEAD, влияющем на кандидатов, повторно определить объём Review. До независимого ACCEPT и отдельного решения владельца production import запрещён.
