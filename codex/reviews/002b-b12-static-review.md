# Независимый static Review B12

**Результат: ACCEPT 9/9.** Проверен candidate HEAD `1920462ac71bcd20db1a82b2778716c11830b3bc`. Все WebP SHA ниже сверены с фактическими файлами, manifest и `assets/batches/B12/v1/qa/SHA256SUMS`; source/master SHA также сверены. Отдельное SHA-bound решение владельца всё ещё требуется до импорта.

## Решение по каждому ID

| ID | Слово | Решение и визуальная оценка при 160 CSS px | Source SHA-256 | Master SHA-256 | Review WebP SHA-256 |
|---|---|---|---|---|---|
| ew-0122 | blue | **ACCEPT** — ясный синий; с purple отчётливо различается. | `9c6e84dce3fd52e710a91e503c71c53b507ca976d1525bc74431a091d51d8620` | `f6a1fce4d8cc78bafe2d316ae29b5b80509069f233b4ed6b7d67d3d12b436aa9` | `afff93d10c03598a0a0c708ed9280dc02d2e904e6cbac2daa513a7cb64c69ee0` |
| ew-0123 | green | **ACCEPT** — узнаваемый зелёный, не уходит в teal или olive; серия сохранена. | `a140d484aca3327cf14bae31e98367dc64f144b64e46158376b27133fb123c1a` | `9bee1d2e4d1b17a6d1b5b854dcccb49d6d29e6f86ec516c07da8b7fad5f59406` | `d352b2dd6b5e592204c28729d4ca8561301c9562ad31e1cd941183a95cd18afd` |
| ew-0124 | yellow | **ACCEPT** — ясный жёлтый, не cream; хорошо отделяется от orange. | `a897d3ff3052d466d6c5333288ae141f8dcb42ca29b857d1a86b63b2c827f018` | `c4b355d441ecfa494b34bfe6d87c5d00ff7c544d8970617bb66352294401b6f1` | `4a89ade5deddf11e3f6f926a1ded871ef7dff9a6d3e868f9c5e0a3f5a4fb53a4` |
| ew-0125 | black | **ACCEPT** — почти чёрная поверхность сохраняет отдельный шар благодаря блику и тёмно-серой обводке; не сливается с brown. | `bc19055c73bc67dfe45525fae14c4258019955103f16bf020997033967cf298f` | `b42a3f8ee5ae62120825900b7e0b409b9263929247751fe93e0bc053c13df968` | `88ea07ef173623a509015791ba35dc1a6ba2ce0bf5592a922e8c0a49a9796107` |
| ew-0126 | white | **ACCEPT** — поверхность белая; тёмная обводка сохраняет силуэт на нейтральном фоне. | `80d477285c432c269f1d67da22a0f385006b2da686a61a78d50449c03f83e8f1` | `00c35db5fbbdd398d82ebaf461af162f2f1aaf0f2102941a38ade108d0cdde2c` | `116deacf40993e3a1bc57ed190d6841822a18c949af381ebd4596a7c5874e4f5` |
| ew-0127 | brown | **ACCEPT** — уверенно коричневый и заметно светлее black. | `e32823c2af22967adae0bc53cf03003d5c5a4cb3849a35fe0c806a9506c0efa8` | `9217e9b18074a1fec7eab315e1aa10f78225136a7fdcf6b93c9bd172224a4f31` | `9688c7ac6a2245fed34661f8f2b73a9ec9847f20b29372c337338ed54e5e046b` |
| ew-0128 | pink | **ACCEPT** — отчётливый pink, визуально не смешивается с approved red. | `f789118335aaca7144a7ce748c93a9eadcf034ff49d8a49a3d76037e1d5e3564` | `2649aa19159a2a98fc518b2506013c19047d4bb5f896d82a6634208cc33a7c10` | `34d8a914122f3961f38d87ba1f1a560ade3e18cc5815c85c71e87ddaff9c9d39` |
| ew-0129 | orange | **ACCEPT** — уверенный оранжевый, хорошо отделён от yellow. | `8a3e9740fb17a38b4ecb56076a6879140f1b49a00ac4d7308d08236de216d9ad` | `caf01e4df9fbe712df59357d01523c24f40a11336bd5c200b124747707e9dedb` | `a6aebc90597ef30971152e353f21298bc4a0cdf3631ffc2e2ed006ac3c44341e` |
| ew-0130 | purple | **ACCEPT** — фиолетовый уверенно отличается от blue. | `5301960a8f3f95307b6f46ccb8a99cfa19263ddb88eb57a49551f436f310a741` | `c3e2652033ed82be5b9d43e636cd7ccea5401ae9a02f90a5669eee6063e80e68` | `a526cec51008fd30c7daec4821379d3b2c395e855203ed29317db4a7e8ca7a5c` |

## Сравнение и технические проверки

Просмотрена [галерея B12](../../docs/content/B12_REVIEW.md) и парные снимки всех пяти обязательных сравнений при **160 CSS px, DPR 2/3/4**. Blue/purple, pink/red, orange/yellow и black/brown визуально различимы во всех трёх вариантах. У white и фона малая дистанция центральных цветов (ΔE76 2,36), однако яркая поверхность и тёмная обводка сохраняют читаемый круглый силуэт. ΔE76 служит только справочным измерением центрального цвета.

- Проверены ровно девять ID B12; source/master/WebP SHA-256 все уникальны. 27 файловых хэшей совпали с manifest; 28 записей SHA256SUMS прошли проверку вместе с утверждённым красным эталоном.
- `ew-0121 red` имеет прежний SHA `4fa1fde9b887bad2073ca198055ea9f8996539de7f814c518da0f4ab08695d38`.
- Source — квадратные RGB PNG; master — RGB PNG 1024×1024; review WebP — 512×512, static, opaque, sRGB, фон `#F7F8FA`, метаданные удалены. Chromium: 160.0.8195.19; Playwright 1.66.0.
- WebP имеют размер 4,83–7,36 KiB — ниже рекомендованного диапазона 25–70 KiB и ниже жёсткого лимита 100 KiB. Padding не добавлялся; видимых артефактов при просмотре нет.
- Кандидаты находятся только в `assets/batches/B12/v1/`; `app/public`, production manifest, catalog и `starter-v1.json` не изменялись. Анимаций B12 нет. Production manifest сохраняет 123 approved / 27 planned.
- Push CI [#306](https://github.com/dvpot/EnglishWords/actions/runs/50366316326) и PR CI [#307](https://github.com/dvpot/EnglishWords/actions/runs/50366332644) успешны на candidate HEAD: 105/105 тестов, content validation 150 записей, Browser QA и воспроизводимая draft-сборка.

Это headless browser QA; физические устройства и Telegram WebView не проверялись. Static Review не заменяет отдельное SHA-bound решение владельца.
