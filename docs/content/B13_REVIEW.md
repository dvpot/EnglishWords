# B13 Numbers — пакет независимого Review

**Статус:** static Review, SHA-bound решение владельца, импорт и независимый post-import Review завершены. Post-import Review — ACCEPT 9/9 на HEAD `4c83e5a95a7332932ee5a0683917198fc63473c4`, [PR #2 comment 7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988). Результат зарегистрирован в [B13 post-import Review](../../codex/reviews/002b-b13-import-review.md). Production manifest: 141 approved / 9 planned. Владелец разрешил активировать B14; активное задание — [002B-B14](../../codex/tasks/002b-b14-position.md).

## Владелец / контекст

B12 закрыта после post-import Review ACCEPT 9/9; решение владельца и разрешение активировать B13 записано в [PR #2 comment 7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881). B13 исключает утверждённый `ew-0133 three` и готовит остальные числа: `ew-0131`, `ew-0132`, `ew-0134`–`ew-0140`.

## Независимый визуальный Review

ChatGPT принял визуальную серию **ACCEPT 9/9** на HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`; запись владельца — [PR #2 comment 7853576918](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7853576918). Просмотрены фактические галереи Chromium при 160 CSS px и DPR 2/3/4. Подтверждены правильное количество яблок и разделение объектов; программная композиция из утверждённого мотива соответствует заданию. Утверждённый `ew-0133 three` нужно сохранить.

Визуальный ACCEPT дополнен независимой технической проверкой. ChatGPT подтвердил фактические байты на exact HEAD `f981a28b1be976423cc1ce786d603231c21fc0ea`: [Review ACCEPT 9/9](../../codex/reviews/002b-b13-static-review.md), зарегистрированный в [PR #2 comment 7866367124](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866367124). Проверка Review включала фактические SHA-256 из GitHub API.

- `npm run assets:b13:verify-sha256` поддерживает pre/post-import lifecycle и подключён к полному `npm run check`; `npm run assets:b13:record-sha256` записывает отдельный post-import результат без перезаписи исторического audit.
- Фактические SHA **27/27** source/master/WebP ресурсов совпали с manifest, provenance и `SHA256SUMS`; девять WebP SHA в галерее совпали с manifest.
- Регрессионные тесты покрывают pre/post lifecycle, неподтверждённые решения и SHA, подмену импортированных байтов, частичный импорт и последующее одобрение заранее запланированной строки.
- Исходная проверка сохранена неизменной: [sha256-verification.json](../../assets/batches/B13/v1/qa/sha256-verification.json), SHA-256 `01fb20081c2fa088e15998236bfd0ed1cf49c436195056a3b654a1ea41674596`. Immutable production baseline сохранён в `qa/pre-b13-production-manifest.json`, SHA-256 `94261ca5c9a8fb4e94cdcb7b22a5c6b15455c03480f178a167ad86240a3f1f89`.
- Актуальная проверка на import HEAD `530ae0286ca10528e2e1135cc72edbfd7206a2be` охватывает 27 candidate source/master/WebP ресурсов, девять production-копий, решения и checksum inventory: **55/55** записей. [Post-import lifecycle result](../../assets/batches/B13/v1/qa/sha256-lifecycle-post-import.json), SHA-256 `9a8cdc3e6ce01f2cbe7e3be48f5bab1af9f5dc78f4513b0155e5509b6f85d760`. Production manifest SHA-256 — `ccdc8f1bd37b271307ededd334faf9a517da4fc21457560febc80f59ff17c49e`.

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

## Зарегистрированные решения и импорт

Независимый технический Review ChatGPT — ACCEPT 9/9, комментарий PR #2 [7866367124](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866367124). Владелец утвердил ровно девять перечисленных WebP по SHA из этого Review: [B13_OWNER_DECISION.md](B13_OWNER_DECISION.md), [PR #2 comment 7866774977](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866774977).

Независимый post-import Review — ACCEPT 9/9 на import HEAD `4c83e5a95a7332932ee5a0683917198fc63473c4`; владелец зарегистрировал результат и разрешил активировать B14 в [PR #2 comment 7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988). Результат записан в [002b-b13-import-review.md](../../codex/reviews/002b-b13-import-review.md). В этой ревизии production manifest содержит 141 approved / 9 planned; 132 ранее approved rows неизменны.

Штатный `assets:batch:import` выполнил dry-run для девяти ID, затем импортировал 9/9. Повторный запуск вернул все девять в `alreadyImported`, не изменив файлы. Production manifest содержит 150 строк: 141 approved / 9 planned. Все прежние 132 approved строки сохранены побайтно; production-копии совпадают с одобренными SHA. `ew-0133 three` static WebP и SVG-анимация сохранены.

Полный локальный `npm run check` прошёл на Node.js 26.15.0: lifecycle SHA check — 27/27 candidate resources, 9/9 production copies и 55/55 inventory entries; тесты — 112/112; content validation — 150 entries и 150 static rows; animation validators v1/v2 и 002C-B успешны; legacy baseline — 82/82. Два draft build воспроизводимы, итоговый payload SHA-256 `135f125267b333be2229e0b6670e8715a3139764cfe6d5d55d03989774da911c`; Browser QA прошёл. Animation QA v1 — 9 assertions / 15 viewport / 9 resolution samples; v2 — 15 / 15 / 9; 002C-B — 10 checks / 126 mobile samples.

Push CI [#50487786236](https://github.com/dvpot/EnglishWords/actions/runs/50487786236) и PR CI [#50487794242](https://github.com/dvpot/EnglishWords/actions/runs/50487794242) завершились success на import HEAD `530ae0286ca10528e2e1135cc72edbfd7206a2be`.

Историческая точка до post-import Review: следующим gate был независимый post-import Review ChatGPT, а B14 ожидала его принятия. Review завершён ACCEPT 9/9; владелец разрешил активировать B14.

## Требования к post-import Review (выполнено)

Post-import Review должен был сверить девять production-файлов с одобренными SHA и candidate WebP, подтвердить 141/9, неизменность прежних 132 строк и `ew-0133`, изучить lifecycle report, regression tests, CI и ограничения QA. Владелец зарегистрировал ACCEPT 9/9 на import HEAD `4c83e5a95a7332932ee5a0683917198fc63473c4`; [Review record](../../codex/reviews/002b-b13-import-review.md) сохраняет результат. После этого B14 разрешена и активирована.
