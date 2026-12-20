# SHA-bound решение владельца по статическим WebP B10 v1

Дата регистрации: 2026-12-18. Время регистрации решения: 2026-12-18T12:36:57Z.

## Решение и область

В ответ на запрос о приёме статических иллюстраций B10 `ew-0102`–`ew-0116` по SHA из [независимого Review](../codex/reviews/002b-b10-static-review.md) владелец проекта ответил: «Утверждаю B10 v1 целиком по SHA из Review». **Принять все 15/15 статических WebP и разрешить импорт только файлов, перечисленных ниже с точными путём, SHA-256 и размером.** Решение относится только к этим WebP. Оценки анимации, будущие motion-файлы и другие версии кандидатов этим решением не утверждаются.

Review проверил кандидатов на HEAD `e7588a021340241c1d795826c442e939a7c8e7de`. На текущем HEAD `38c385f8edfdd51b7720697be2e30f2274e05c1d` все 15 review WebP повторно сверены по SHA-256 с manifest; байты кандидатов не менялись. Перед импортом штатный pipeline повторно проверит файлы, provenance, production rows и SHA.

## Утверждённые SHA-256

| ID | Lemma | Candidate WebP | SHA-256 | Размер, байт |
| --- | --- | --- | --- | ---: |
| ew-0102 | small | `assets/batches/B10/v1/review-webp/ew-0102.webp` | `974316ebd1f983dc45110fe1e59e44f762fd02893b244df15072c07d18667e27` | 5172 |
| ew-0103 | long | `assets/batches/B10/v1/review-webp/ew-0103.webp` | `7861403feb566cea3078cda8d68d2443819e153e623a592752c24d3f6145c77f` | 5024 |
| ew-0104 | short | `assets/batches/B10/v1/review-webp/ew-0104.webp` | `ff9f4950e8d4f3ab684de62f929c239b5f600ec4dc5cd9caeabeaa45d597bd5b` | 3556 |
| ew-0105 | new | `assets/batches/B10/v1/review-webp/ew-0105.webp` | `de6e89d29be00d8bf18ed3fa9c213ebb1092ec5de91839a0ce6e71dfe3df6f18` | 8130 |
| ew-0106 | old | `assets/batches/B10/v1/review-webp/ew-0106.webp` | `01a630027844e05fb09abede26f640c8262dd3859713eb15b6a240110ae19377` | 8578 |
| ew-0107 | good | `assets/batches/B10/v1/review-webp/ew-0107.webp` | `9f12d830ef38008e350b0c240b35005df19c0ce9b0cd26bf59a6d3e3fc65921b` | 8100 |
| ew-0108 | bad | `assets/batches/B10/v1/review-webp/ew-0108.webp` | `bc5b86618ff27d0977b36c4a286a4a9a33d3419692a3ce77669d9cadc27b9d88` | 8098 |
| ew-0109 | hot | `assets/batches/B10/v1/review-webp/ew-0109.webp` | `a4754e3d8b532af33c18c51a932f99e1054ee3fc76df8a6da32e81eed34fc403` | 7572 |
| ew-0110 | cold | `assets/batches/B10/v1/review-webp/ew-0110.webp` | `6febebc53f8df6d31206d5170ab2dc063c39fb867954658c361fb431c313a4b9` | 9832 |
| ew-0111 | happy | `assets/batches/B10/v1/review-webp/ew-0111.webp` | `e773027b739e5c944173300414b038393dc1cd2942a5f4c7918dfe6095b67e77` | 11962 |
| ew-0112 | sad | `assets/batches/B10/v1/review-webp/ew-0112.webp` | `2b206fe7571610705b10c83e69a5160d41cf410950c4905e280080fee0a85016` | 11474 |
| ew-0113 | clean | `assets/batches/B10/v1/review-webp/ew-0113.webp` | `b0339d1d09af0174052680edf0b0463b758b76da47dc01b904eb7c0959d87827` | 5448 |
| ew-0114 | dirty | `assets/batches/B10/v1/review-webp/ew-0114.webp` | `930736df8fff7c6f137a12ed02ab20e782602b99ac4d656ecb56167ec4f44ef3` | 6666 |
| ew-0115 | easy | `assets/batches/B10/v1/review-webp/ew-0115.webp` | `4796f5794a1d5aeaef086f2ecdc3092decf190b9d50e1bcbd2e9d279acf32ae5` | 7958 |
| ew-0116 | difficult | `assets/batches/B10/v1/review-webp/ew-0116.webp` | `5e913a24e87612d7a93c4497e57cac70c960ea95b1f88e23ad03ec4963159236` | 9446 |

Импорт разрешён только для этих 15 WebP. Производственный каталог изменяется штатным batch importer; прежние утверждённые файлы должны остаться неизменными. Решение не разрешает merge PR, release, deploy или публикацию в Telegram.
