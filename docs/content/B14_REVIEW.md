# B14 — пакет независимого Review

**Партия:** B14, revision 1, девять статических кандидатов.
**Статус:** независимый pre-import Review ACCEPT 9/9; владелец утвердил все девять SHA, импорт выполнен. Ожидается независимый итоговый post-import Review ChatGPT.
**Производственный manifest:** 150 `approved` / 0 `planned`; 141 ранее утверждённая строка и её ресурсные байты сохранены.
**Решение о запуске партии:** B14 активирована после post-import Review B13 ACCEPT 9/9 и разрешения владельца в [комментарии PR #2 №7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988).

## Галерея кандидатов

Изображения ниже — статические WebP-превью 512×512. `under` показан только как ранее утверждённый стилевой ориентир и не входит в B14.

| ew-0141 · in | ew-0142 · on | ew-0144 · near |
| --- | --- | --- |
| <img src="../../assets/batches/B14/v1/review-webp/ew-0141.webp" alt="Красный шар внутри открытой синей коробки, in" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0142.webp" alt="Красный шар на синей коробке, on" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0144.webp" alt="Красный шар на заметном расстоянии от синей коробки, near" width="200"> |
| ew-0145 · behind | ew-0146 · in front of | ew-0147 · between |
| <img src="../../assets/batches/B14/v1/review-webp/ew-0145.webp" alt="Красный шар частично скрыт за синей коробкой, behind" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0146.webp" alt="Красный шар перед синей коробкой, in front of" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0147.webp" alt="Красный шар между двумя синими коробками, between" width="200"> |
| ew-0148 · next to | ew-0149 · up | ew-0150 · down |
| <img src="../../assets/batches/B14/v1/review-webp/ew-0148.webp" alt="Красный шар касается синей коробки сбоку, next to" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0149.webp" alt="Красный шар и стрелка вверх, up" width="200"> | <img src="../../assets/batches/B14/v1/review-webp/ew-0150.webp" alt="Красный шар и стрелка вниз, down" width="200"> |

### Референсы стиля

| approved `under` pilot | approved red sphere |
| --- | --- |
| <img src="../../assets/pilot/v1/master/ew-0143.png" alt="Утверждённый пилот under" width="200"> | <img src="../../assets/pilot/v1/master/ew-0121.png" alt="Утверждённая иллюстрация красной сферы" width="200"> |

## Идентичность WebP-кандидатов

Каждый SHA-256 ниже относится к точным байтам превью из галереи. Все файлы имеют размеры 512×512 и находятся вне `app/public`.

| ID | Слово | WebP, байт | SHA-256 |
| --- | --- | ---: | --- |
| ew-0141 | `in` | 8 650 | `43ec92ac21c6215d4290ca74641a9920aa9c8c9ea417914e7873c7d4ea03990b` |
| ew-0142 | `on` | 7 322 | `512b85ecd3d6b7d9710fbe5d336abde4f6cabe0d49a13081edb5e110cdf41742` |
| ew-0144 | `near` | 5 506 | `d6fe5a6ba9d83fd0dfde21da0cf9c67992bb5279c5f081cfe9c02248a444d3d3` |
| ew-0145 | `behind` | 6 430 | `cbaf31460b0f132335cc14925e9e3f7ebd21ad63c60a5c290a2adf6fb1bdddbb` |
| ew-0146 | `in front of` | 7 784 | `ec594bb5154f1ac4ebe0ce4c63598a68901bd0f7ed20fe210e068a7ea2c06950` |
| ew-0147 | `between` | 5 766 | `769f28858e5d6518c548fed86701a6f118d3aa5dad4304d6d39070e8f9b506b9` |
| ew-0148 | `next to` | 5 608 | `4a842756543ae88ed70c203b787dc2af86d63f97236d57cd1c3127420e6413fe` |
| ew-0149 | `up` | 5 498 | `3a2c2315c7471cf29c3d070174b022653f00138e6cdee9ba34e12c0e0449a9ca` |
| ew-0150 | `down` | 5 792 | `975e9c4ffaa8535613f1cdd8bf1f5d30afe71c70e4dc3d8cbd38da3c358fdbdc` |

Исходные PNG 1254×1254, мастера PNG 1024×1024 и точные данные генерации описаны в [manifest](../../assets/batches/B14/v1/manifest.json), [provenance](../../assets/batches/B14/v1/provenance.json) и [промптах](../../assets/batches/B14/v1/prompts.md). Встроенный инструмент не сообщает версию сервиса и модели; эти поля сохранены как недоступные, значения не предполагаются.

## Проверки для независимого Review

- Сверить связь каждого рисунка со словом, примером и brief в [B14_POSITION.md](B14_POSITION.md).
- Проверить единообразие красного шара, синей коробки, ракурса, масштаба, фона `#F7F8FA`, контура, света и безопасных полей относительно утверждённых референсов.
- Отдельно оценить читаемость `in` (открытая коробка), `behind` / `in front of`, `between`, а также разницу `near` (видимый зазор) и `next to` (касание).
- Проверить отсутствие подписей, посторонних предметов, рамок и watermark; стрелки есть только у `up` и `down`.
- Оценить, не нужна ли анимация для каждого значения, с учётом autoplay, циклического повтора, мобильного Telegram UI, статического poster, Stop/Replay и reduced motion. Редакционное обоснование находится в [оценке анимации](B14_ANIMATION_ASSESSMENT.md); animation assets в B14 не создавались.
- Провести технический Review скриптов подготовки, manifest/provenance, контрольных сумм, защиты от импорта и воспроизводимого QA по указанному в PR HEAD.

## Браузерный QA

Локальная браузерная проверка декодировала 9 кандидатов и утверждённый `under` reference при всех девяти сочетаниях размера 160/200/240 CSS px и DPR 2/3/4. Во всех случаях проверены геометрия, порядок ID, ошибки страницы и отсутствие горизонтальной прокрутки. Автоматическое сравнение цвета и пиксельных границ подтверждает для `near` минимум 32 px зазора и минимум 32 px разницы относительно `next to`; измерено 44 px и −13 px соответственно в 512 px изображениях. Это геометрическая проверка пары, а не замена визуальному решению человека.

Снимки сетки: [160px DPR2](../../assets/batches/B14/v1/qa/screenshots/gallery-160css-dpr2.png), [160px DPR3](../../assets/batches/B14/v1/qa/screenshots/gallery-160css-dpr3.png), [160px DPR4](../../assets/batches/B14/v1/qa/screenshots/gallery-160css-dpr4.png), [200px DPR3](../../assets/batches/B14/v1/qa/screenshots/gallery-200css-dpr3.png), [240px DPR3](../../assets/batches/B14/v1/qa/screenshots/gallery-240css-dpr3.png). Полный отчёт — [browser-results.json](../../assets/batches/B14/v1/qa/browser-results.json); контрольная копия production manifest до B14 — [pre-b14-production-manifest.json](../../assets/batches/B14/v1/qa/pre-b14-production-manifest.json). CI проверяет наличие пяти снимков и повторно выполняет viewport QA; сами PNG не входят в checksum inventory, так как байты экранного рендеринга различаются между локальной системой и GitHub runner. SHA источников, мастеров, WebP, скриптов, manifest и результатов QA фиксируются и проверяются.

Полный контрольный список содержимого находится в [SHA256SUMS](../../assets/batches/B14/v1/SHA256SUMS). Локальные команды проверки: `npm run assets:b14:qa` и `npm run assets:b14:verify`; обе включены в `npm run check`. Исторические pre-import manifest, checksum inventory и animation manifest побайтно закреплены в [post-import lifecycle audit](../../assets/batches/B14/v1/qa/lifecycle-post-import.json).

## Решение владельца и импорт

Владелец утвердил B14 v1 целиком по SHA из Review в [PR #2 comment 7891562691](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7891562691), привязанном к candidate HEAD `d7009410b5e29de9a1b5eb508ddf5471d0cb0f72`. Полное решение и таблица точных SHA: [B14_OWNER_DECISION.md](B14_OWNER_DECISION.md). Pre-import visual/technical Review ACCEPT 9/9 записан в [PR #2 comment 7891439586](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7891439586).

Штатный batch importer прошёл dry-run 9/9, импортировал 9/9 точных WebP; повторный вызов вернул все девять ID как `alreadyImported`. Production manifest теперь 150 approved / 0 planned. Проверка B14 подтверждает совпадение всех девяти public-файлов с одобренными SHA и байтами кандидатов, неизменность 141 предыдущего approved WebP, двух production SVG-анимаций и их poster-файлов. Исторические pre-import manifest, 46-строчный SHA inventory и animation manifest сохранены под закреплёнными SHA-256. Lifecycle verifier покрыт регрессионными тестами для до- и послеимпортного состояний, изменения старых строк и частичного импорта.

Итоговый пакет фактического импорта, локальных проверок и CI: [отчёт производства Task 002](../../codex/reports/002-content-production-final.md) и [запрос итогового Review](../../codex/reviews/002b-b14-import-review.md). PR #2 остаётся open/draft. Merge, release, deploy и публикация в Telegram не выполнялись.
