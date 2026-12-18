# B08 — post-import Review

Статус: **ACCEPT 15/15** на точной ревизии `38db49c5b67fc0ec75bb21d7b5839def347d43b7` (проверенный импортный HEAD). SHA-bound решение владельца записано в [B08_OWNER_DECISION.md](../../docs/content/B08_OWNER_DECISION.md); импортный коммит — [d416332](https://github.com/dvpot/EnglishWords/commit/d4163325dd145cfeffd173f8894763ed1ad511c6).

## Проверки

- Все 15 WebP повторно получены из production-путей GitHub на проверенной ревизии; фактические SHA-256 и размеры совпали с manifest и точным решением владельца.
- Все прежние 75 approved-записей `data/content/assets-v1.json` сравнены с базой до импорта `4812869c842e2497ad248fbdce40b3c2cf1ab966`; изменённых строк — **0**.
- Production manifest: **90 approved / 60 planned**. SHA-256 его точного JSON-файла: `528d9c5c8f952f81e04462104d79631695d81c89d057f029a48b1e75aac1c548`. Тот же static-manifest SHA записан в `data/content/animations-v1.json` и в двух dev-baseline файлах `assets/animation-pilot/v2/manifest.json` и `assets/animation-pilot/002c-b/v1/candidate-index.json`; последние оба показывают 90/60.
- Production animation manifest по-прежнему содержит только `ew-0040` и `ew-0133`. SVG/GIF-кандидаты B08 не добавлены в production и не включены в Telegram runtime.
- GitHub Actions на проверенном HEAD успешны: [Push CI #50231096134](https://github.com/dvpot/EnglishWords/actions/runs/50231096134) и [PR CI #50231105327](https://github.com/dvpot/EnglishWords/actions/runs/50231105327). Пройдено **105/105 тестов**, валидация контента, pilot manifests, byte-identical animation imports, сборка payload и Browser QA.
- Browser QA обнаружил устаревшие ожидания для `ew-0074`: v1 ожидал пустой постер после появления принятой статики, а v2 продолжал считать старый dev-прототип активным. QA приведён к актуальному состоянию: B08 `give` остаётся static-only в v1; v2 таймлайн проверяется на активной сцене `ew-0149 up`, архивный `ew-0074` проверяется отдельно как статичный.

## Фактические production WebP

Изображения ниже загружаются из production-пути на проверенном GitHub HEAD; это фактические WebP, не скриншоты. Полная галерея и визуальные заметки — в [B08_REVIEW.md](../../docs/content/B08_REVIEW.md).

| ID | Слово | Production path | SHA-256 | байт |
| --- | --- | --- | --- | ---: |
| ew-0071 | go | `app/public/assets/vocabulary/ew-0071.webp` | `202d42c8af615f3719899a9078f3eebd78d560423368428d6cc250381019f202` | 16330 |
| ew-0072 | come | `app/public/assets/vocabulary/ew-0072.webp` | `ecac989e6bbdcd676eb7835d3c36b897376dabf7541fc702288a02c2b8287c18` | 15562 |
| ew-0073 | get | `app/public/assets/vocabulary/ew-0073.webp` | `cc98252e8972742f71188af97675a6069e0d7ad64092256367ca07845e4f1324` | 18336 |
| ew-0074 | give | `app/public/assets/vocabulary/ew-0074.webp` | `248c124a9362d651ceba06ac9dbb86ef7a5d4415b213bc59aafa57f62644af3b` | 18404 |
| ew-0075 | take | `app/public/assets/vocabulary/ew-0075.webp` | `41ae7184fef6701883903e25ab7c6ecac2a0ffc19cc0f69b04b02c69b5396129` | 7234 |
| ew-0076 | make | `app/public/assets/vocabulary/ew-0076.webp` | `12e16851790fb6094e09cbf0964775661d0526d1ceb785ea7e9afd0b43df66d2` | 16754 |
| ew-0077 | do | `app/public/assets/vocabulary/ew-0077.webp` | `5fc5896b96f6c253320498e961b755c9a830df4b48dcc0b19802716c31e6aa7a` | 14940 |
| ew-0078 | see | `app/public/assets/vocabulary/ew-0078.webp` | `9fba7d12a7767d3d3e5af4501aef663707b96ff0218fa722f4ee50b34b9a5e1d` | 8852 |
| ew-0079 | look | `app/public/assets/vocabulary/ew-0079.webp` | `f081d9e1d678a0ca980c427f7670a547b1888a96f12f381eb10e87afbfce91ae` | 13178 |
| ew-0080 | hear | `app/public/assets/vocabulary/ew-0080.webp` | `1d5071c5939c50d295b6735e08c2743a3ff2c4dc2f1937f92735d9026ec27996` | 10558 |
| ew-0081 | listen | `app/public/assets/vocabulary/ew-0081.webp` | `0ad0a1f44ed18887610308160b55fe1698323913930adca3a9a42a501e768b86` | 13384 |
| ew-0082 | say | `app/public/assets/vocabulary/ew-0082.webp` | `d2111fb1661cb56c634376bb2b00c6cdade9e349f6280f223f397d1bb1d7c324` | 19092 |
| ew-0083 | speak | `app/public/assets/vocabulary/ew-0083.webp` | `f1c66c425389933e6aa84398ac7a432bdbb42abcbae167e9b41d660372b475c2` | 19770 |
| ew-0084 | read | `app/public/assets/vocabulary/ew-0084.webp` | `6ab52d7aa274c9e2fd7bc24a0302d7b56bbf312465bccdd14383b82506558f30` | 16796 |
| ew-0085 | write | `app/public/assets/vocabulary/ew-0085.webp` | `e6df1b3c8ff90f835c7024b43831a5cfe6a08372f9f3cb8eff100ce2b92aa59f` | 9464 |

| ew-0071 go | ew-0072 come | ew-0073 get |
| ![ew-0071 go](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0071.webp) | ![ew-0072 come](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0072.webp) | ![ew-0073 get](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0073.webp) |
| ew-0074 give | ew-0075 take | ew-0076 make |
| ![ew-0074 give](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0074.webp) | ![ew-0075 take](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0075.webp) | ![ew-0076 make](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0076.webp) |
| ew-0077 do | ew-0078 see | ew-0079 look |
| ![ew-0077 do](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0077.webp) | ![ew-0078 see](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0078.webp) | ![ew-0079 look](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0079.webp) |
| ew-0080 hear | ew-0081 listen | ew-0082 say |
| ![ew-0080 hear](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0080.webp) | ![ew-0081 listen](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0081.webp) | ![ew-0082 say](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0082.webp) |
| ew-0083 speak | ew-0084 read | ew-0085 write |
| ![ew-0083 speak](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0083.webp) | ![ew-0084 read](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0084.webp) | ![ew-0085 write](https://raw.githubusercontent.com/dvpot/EnglishWords/38db49c5b67fc0ec75bb21d7b5839def347d43b7/app/public/assets/vocabulary/ew-0085.webp) |

| Ограничение | Значение |
| --- | --- |
| Проверка окружения | GitHub Actions Chromium/Playwright; локальный CLI importer и локальный полный check в этой рабочей папке не запускались, так как нет checkout проекта. |
| Реальное устройство / Telegram | Не проверялись в этой работе; headless Browser QA и CI не подтверждают поведение физического телефона или Telegram WebView. |
| Слияние / публикация | PR #2 остаётся open/draft; merge, release, deploy и публикация в Telegram не выполнялись. |

Следующее задание — [B09 actions](../../codex/tasks/002b-b09-actions.md); состав и briefs — [B09_ACTIONS.md](../../docs/content/B09_ACTIONS.md).