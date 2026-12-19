# B12 — галерея статических иллюстраций

Независимый static Review принял 9/9 кандидатов на HEAD `1920462ac71bcd20db1a82b2778716c11830b3bc`; исправленная таблица SHA зафиксирована на HEAD `0598cc37f513398e4cd402945c9734a5217f8565`. Владелец утвердил все девять точных SHA; штатный importer добавил 9/9 WebP. Production manifest: **132 approved / 18 planned**. Пакет для независимого post-import Review: [отчёт импорта B12](../../codex/reports/002b-b12-import.md). Для B12 анимации не создавались.

- Задание: [Task 002B-B12](../../codex/tasks/002b-b12-colors.md).
- Brief: [B12_COLORS.md](B12_COLORS.md).
- Утверждённый неизменяемый эталон: [ew-0121 red](../../app/public/assets/vocabulary/ew-0121.webp), SHA-256 `4fa1fde9b887bad2073ca198055ea9f8996539de7f814c518da0f4ab08695d38`.
- [Полные prompt/output provenance](../../assets/batches/B12/v1/provenance-prompts.json), [batch manifest](../../assets/batches/B12/v1/manifest.json), [SHA256SUMS](../../assets/batches/B12/v1/qa/SHA256SUMS).
- Candidate Review HEAD: `1920462ac71bcd20db1a82b2778716c11830b3bc`.
- SHA-table correction and owner-approval basis: `0598cc37f513398e4cd402945c9734a5217f8565`; see [B12_OWNER_DECISION.md](B12_OWNER_DECISION.md).

## Палитра при 160 CSS px

![ew-0121 red и девять кандидатов B12 при 160 CSS px, Chromium DPR 2](../../assets/batches/B12/v1/qa/palette-160-dpr2.png)

![ew-0121 red и девять кандидатов B12 при 160 CSS px, Chromium DPR 3](../../assets/batches/B12/v1/qa/palette-160-dpr3.png)

![ew-0121 red и девять кандидатов B12 при 160 CSS px, Chromium DPR 4](../../assets/batches/B12/v1/qa/palette-160-dpr4.png)

## Пять обязательных сравнений при 160 CSS px

![B12 сравнительные пары, 160 CSS px, DPR 2](../../assets/batches/B12/v1/qa/pairs-160-dpr2.png)

![B12 сравнительные пары, 160 CSS px, DPR 3](../../assets/batches/B12/v1/qa/pairs-160-dpr3.png)

![B12 сравнительные пары, 160 CSS px, DPR 4](../../assets/batches/B12/v1/qa/pairs-160-dpr4.png)

| Пара | RGB центра шара / фона после WebP декодирования | ΔE76 |
|---|---:|---:|
| blue / purple | [24, 95, 235] / [135, 69, 182] | 31.25 |
| pink / approved red | [242, 112, 167] / [226, 57, 45] | 54.06 |
| orange / yellow | [243, 133, 27] / [254, 206, 12] | 41.55 |
| black / brown | [30, 30, 32] / [126, 84, 66] | 37.28 |
| white / light background | [254, 254, 254] / [247, 248, 250] | 2.36 |

ΔE76 приведена как контрольная дистанция центральных пикселей, а не норматив распознавания. Визуальная оценка опирается на inline-кандидаты и парные снимки. Белый шар проверен отдельно: яркая поверхность, тёмная обводка и нейтральный фон.

## Отдельные кандидаты и SHA-256

<table>
<tr><td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0122.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0122.webp" alt="ew-0122 blue" width="160" height="160"></a><br><strong>ew-0122 · blue</strong><br>синий<br><code>5998 байт · afff93d10c03598a0a0c708ed9280dc02d2e904e6cbac2daa513a7cb64c69ee0</code><br>Мастер SHA-256: <code>f6a1fce4d8cc78bafe2d316ae29b5b80509069f233b4ed6b7d67d3d12b436aa9</code><br>Source SHA-256: <code>9c6e84dce3fd52e710a91e503c71c53b507ca976d1525bc74431a091d51d8620</code><br>Output ID: <code>exec-6e1eb9b9-58e9-46f2-b1f5-8e90fb04e972.png</code><br>Prompt SHA-256: <code>d79599f845eeaa7bd5e91b87450d7e05b7bc747dcc90c62d66d09cbc3f0467f6</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0123.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0123.webp" alt="ew-0123 green" width="160" height="160"></a><br><strong>ew-0123 · green</strong><br>зелёный<br><code>6014 байт · d352b2dd6b5e592204c28729d4ca8561301c9562ad31e1cd941183a95cd18afd</code><br>Мастер SHA-256: <code>9bee1d2e4d1b17a6d1b5b854dcccb49d6d29e6f86ec516c07da8b7fad5f59406</code><br>Source SHA-256: <code>a140d484aca3327cf14bae31e98367dc64f144b64e46158376b27133fb123c1a</code><br>Output ID: <code>exec-d7b11dd8-402b-4a4f-87b0-88dbda3147b8.png</code><br>Prompt SHA-256: <code>1b28193a3cc0479d3940d76fe59f4ee148b5a84413c1e16146b0dc1faeff3918</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0124.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0124.webp" alt="ew-0124 yellow" width="160" height="160"></a><br><strong>ew-0124 · yellow</strong><br>жёлтый<br><code>7532 байт · 4a89ade5deddf11e3f6f926a1ded871ef7dff9a6d3e868f9c5e0a3f5a4fb53a4</code><br>Мастер SHA-256: <code>c4b355d441ecfa494b34bfe6d87c5d00ff7c544d8970617bb66352294401b6f1</code><br>Source SHA-256: <code>a897d3ff3052d466d6c5333288ae141f8dcb42ca29b857d1a86b63b2c827f018</code><br>Output ID: <code>exec-8d0609cd-e3be-45e8-a2b7-be85893dd305.png</code><br>Prompt SHA-256: <code>4b7211163e5da46ca71b20943ec14de4a4c82411b8ee4fb648e96849bbf29bf7</code></td></tr>
<tr><td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0125.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0125.webp" alt="ew-0125 black" width="160" height="160"></a><br><strong>ew-0125 · black</strong><br>чёрный<br><code>4948 байт · 88ea07ef173623a509015791ba35dc1a6ba2ce0bf5592a922e8c0a49a9796107</code><br>Мастер SHA-256: <code>b42a3f8ee5ae62120825900b7e0b409b9263929247751fe93e0bc053c13df968</code><br>Source SHA-256: <code>bc19055c73bc67dfe45525fae14c4258019955103f16bf020997033967cf298f</code><br>Output ID: <code>exec-c9456f49-1639-4889-aafe-11cc01b58496.png</code><br>Prompt SHA-256: <code>53ce0f1a7866e11ca76d238191626ccbe9e3588c49f8601d75628d86583802f6</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0126.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0126.webp" alt="ew-0126 white" width="160" height="160"></a><br><strong>ew-0126 · white</strong><br>белый<br><code>5500 байт · 116deacf40993e3a1bc57ed190d6841822a18c949af381ebd4596a7c5874e4f5</code><br>Мастер SHA-256: <code>00c35db5fbbdd398d82ebaf461af162f2f1aaf0f2102941a38ade108d0cdde2c</code><br>Source SHA-256: <code>80d477285c432c269f1d67da22a0f385006b2da686a61a78d50449c03f83e8f1</code><br>Output ID: <code>exec-3e5e9b62-4388-4f3d-9ee9-c5cbd7ab6bc3.png</code><br>Prompt SHA-256: <code>35018018e41b24ef64dfe24c0c70812d5677d75eebb7c254b2328fc6f5a86e77</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0127.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0127.webp" alt="ew-0127 brown" width="160" height="160"></a><br><strong>ew-0127 · brown</strong><br>коричневый<br><code>5286 байт · 9688c7ac6a2245fed34661f8f2b73a9ec9847f20b29372c337338ed54e5e046b</code><br>Мастер SHA-256: <code>9217e9b18074a1fec7eab315e1aa10f78225136a7fdcf6b93c9bd172224a4f31</code><br>Source SHA-256: <code>e32823c2af22967adae0bc53cf03003d5c5a4cb3849a35fe0c806a9506c0efa8</code><br>Output ID: <code>exec-a2559714-0b11-4108-8f98-bd381ad265a8.png</code><br>Prompt SHA-256: <code>33bb7e325a756a93587b5a24468e7d1473134e786576b3e719cf9284ece83d66</code></td></tr>
<tr><td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0128.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0128.webp" alt="ew-0128 pink" width="160" height="160"></a><br><strong>ew-0128 · pink</strong><br>розовый<br><code>6178 байт · 34d8a914122f3961f38d87ba1f1a560ade3e18cc5815c85c71e87ddaff9c9d39</code><br>Мастер SHA-256: <code>2649aa19159a2a98fc518b2506013c19047d4bb5f896d82a6634208cc33a7c10</code><br>Source SHA-256: <code>f789118335aaca7144a7ce748c93a9eadcf034ff49d8a49a3d76037e1d5e3564</code><br>Output ID: <code>exec-d9d42f3f-9e23-4660-9b0e-e09ec2d77154.png</code><br>Prompt SHA-256: <code>c4209f91fa9ee44ab448d4ecdaff244d827ca83af8a7db5874cabec36276dcad</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0129.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0129.webp" alt="ew-0129 orange" width="160" height="160"></a><br><strong>ew-0129 · orange</strong><br>оранжевый<br><code>7142 байт · a6aebc90597ef30971152e353f21298bc4a0cdf3631ffc2e2ed006ac3c44341e</code><br>Мастер SHA-256: <code>caf01e4df9fbe712df59357d01523c24f40a11336bd5c200b124747707e9dedb</code><br>Source SHA-256: <code>8a3e9740fb17a38b4ecb56076a6879140f1b49a00ac4d7308d08236de216d9ad</code><br>Output ID: <code>exec-2ea5db40-0ced-40a3-8c9a-a9f3a39cb249.png</code><br>Prompt SHA-256: <code>ef222c40665be57190a716da1d1a23a80183b29b79553433627cf1a3afac1448</code></td>
<td align="center"><a href="../../assets/batches/B12/v1/review-webp/ew-0130.webp"><img src="../../assets/batches/B12/v1/review-webp/ew-0130.webp" alt="ew-0130 purple" width="160" height="160"></a><br><strong>ew-0130 · purple</strong><br>фиолетовый<br><code>5664 байт · a526cec51008fd30c7daec4821379d3b2c395e855203ed29317db4a7e8ca7a5c</code><br>Мастер SHA-256: <code>c3e2652033ed82be5b9d43e636cd7ccea5401ae9a02f90a5669eee6063e80e68</code><br>Source SHA-256: <code>5301960a8f3f95307b6f46ccb8a99cfa19263ddb88eb57a49551f436f310a741</code><br>Output ID: <code>exec-ffebdcba-852f-44ad-8d2d-5db63a7bb656.png</code><br>Prompt SHA-256: <code>68bd4bbd85b36143e27ba4691709e689172438c886f393f77f42f92aa8833680</code></td></tr>
</table>

## Provenance и файлы

Все исходники — девять отдельных оригинальных результатов встроенного `image_gen.imagegen`, отредактированных от утверждённого `ew-0121 red` с заменой оттенка сферы. Output ID, точные английские prompts, SHA prompts, target hue и SHA эталона записаны в [provenance-prompts.json](../../assets/batches/B12/v1/provenance-prompts.json). Версия imagegen в ответе инструмента не раскрывается. Каждый PNG-исходник сохранён отдельно; штатная команда `scripts/prepare-batch-image.mjs` сформировала master 1024×1024 RGB и review WebP 512×512, sRGB, opaque, q0.82. Все source/master/WebP SHA и byte counts приведены ниже и в manifest.

| ID | Source PNG | Master PNG | Review WebP |
|---|---|---|---|
| ew-0122 | [source PNG](../../assets/batches/B12/v1/source/ew-0122.png) · 946215 B · `9c6e84dce3fd52e710a91e503c71c53b507ca976d1525bc74431a091d51d8620` | [master PNG](../../assets/batches/B12/v1/master/ew-0122.png) · 488859 B · `f6a1fce4d8cc78bafe2d316ae29b5b80509069f233b4ed6b7d67d3d12b436aa9` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0122.webp) · 5998 B · `afff93d10c03598a0a0c708ed9280dc02d2e904e6cbac2daa513a7cb64c69ee0` |
| ew-0123 | [source PNG](../../assets/batches/B12/v1/source/ew-0123.png) · 910494 B · `a140d484aca3327cf14bae31e98367dc64f144b64e46158376b27133fb123c1a` | [master PNG](../../assets/batches/B12/v1/master/ew-0123.png) · 480033 B · `9bee1d2e4d1b17a6d1b5b854dcccb49d6d29e6f86ec516c07da8b7fad5f59406` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0123.webp) · 6014 B · `d352b2dd6b5e592204c28729d4ca8561301c9562ad31e1cd941183a95cd18afd` |
| ew-0124 | [source PNG](../../assets/batches/B12/v1/source/ew-0124.png) · 883520 B · `a897d3ff3052d466d6c5333288ae141f8dcb42ca29b857d1a86b63b2c827f018` | [master PNG](../../assets/batches/B12/v1/master/ew-0124.png) · 458316 B · `c4b355d441ecfa494b34bfe6d87c5d00ff7c544d8970617bb66352294401b6f1` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0124.webp) · 7532 B · `4a89ade5deddf11e3f6f926a1ded871ef7dff9a6d3e868f9c5e0a3f5a4fb53a4` |
| ew-0125 | [source PNG](../../assets/batches/B12/v1/source/ew-0125.png) · 761163 B · `bc19055c73bc67dfe45525fae14c4258019955103f16bf020997033967cf298f` | [master PNG](../../assets/batches/B12/v1/master/ew-0125.png) · 373112 B · `b42a3f8ee5ae62120825900b7e0b409b9263929247751fe93e0bc053c13df968` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0125.webp) · 4948 B · `88ea07ef173623a509015791ba35dc1a6ba2ce0bf5592a922e8c0a49a9796107` |
| ew-0126 | [source PNG](../../assets/batches/B12/v1/source/ew-0126.png) · 677169 B · `80d477285c432c269f1d67da22a0f385006b2da686a61a78d50449c03f83e8f1` | [master PNG](../../assets/batches/B12/v1/master/ew-0126.png) · 288066 B · `00c35db5fbbdd398d82ebaf461af162f2f1aaf0f2102941a38ade108d0cdde2c` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0126.webp) · 5500 B · `116deacf40993e3a1bc57ed190d6841822a18c949af381ebd4596a7c5874e4f5` |
| ew-0127 | [source PNG](../../assets/batches/B12/v1/source/ew-0127.png) · 893189 B · `e32823c2af22967adae0bc53cf03003d5c5a4cb3849a35fe0c806a9506c0efa8` | [master PNG](../../assets/batches/B12/v1/master/ew-0127.png) · 435004 B · `9217e9b18074a1fec7eab315e1aa10f78225136a7fdcf6b93c9bd172224a4f31` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0127.webp) · 5286 B · `9688c7ac6a2245fed34661f8f2b73a9ec9847f20b29372c337338ed54e5e046b` |
| ew-0128 | [source PNG](../../assets/batches/B12/v1/source/ew-0128.png) · 873648 B · `f789118335aaca7144a7ce748c93a9eadcf034ff49d8a49a3d76037e1d5e3564` | [master PNG](../../assets/batches/B12/v1/master/ew-0128.png) · 488226 B · `2649aa19159a2a98fc518b2506013c19047d4bb5f896d82a6634208cc33a7c10` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0128.webp) · 6178 B · `34d8a914122f3961f38d87ba1f1a560ade3e18cc5815c85c71e87ddaff9c9d39` |
| ew-0129 | [source PNG](../../assets/batches/B12/v1/source/ew-0129.png) · 874837 B · `8a3e9740fb17a38b4ecb56076a6879140f1b49a00ac4d7308d08236de216d9ad` | [master PNG](../../assets/batches/B12/v1/master/ew-0129.png) · 462999 B · `caf01e4df9fbe712df59357d01523c24f40a11336bd5c200b124747707e9dedb` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0129.webp) · 7142 B · `a6aebc90597ef30971152e353f21298bc4a0cdf3631ffc2e2ed006ac3c44341e` |
| ew-0130 | [source PNG](../../assets/batches/B12/v1/source/ew-0130.png) · 919834 B · `5301960a8f3f95307b6f46ccb8a99cfa19263ddb88eb57a49551f436f310a741` | [master PNG](../../assets/batches/B12/v1/master/ew-0130.png) · 487917 B · `c3e2652033ed82be5b9d43e636cd7ccea5401ae9a02f90a5669eee6063e80e68` | [review WebP](../../assets/batches/B12/v1/review-webp/ew-0130.webp) · 5664 B · `a526cec51008fd30c7daec4821379d3b2c395e855203ed29317db4a7e8ca7a5c` |

## QA и ограничения

- 9/9 отдельных source PNG, master PNG и WebP побайтно сверены с manifest; SHA source/master/WebP уникальны. Source PNG — квадратные RGB, master — 1024×1024 RGB, WebP — 512×512 static/opaque без EXIF/ICC/XMP; все файлы декодированы Chromium.
- Фон WebP у всех девяти — `#F7F8FA` с проверкой четырёх углов и равномерности; тёмная обводка присутствует и на белом шаре. Жёсткий лимит WebP 100 KiB выполнен; все файлы ниже рекомендованного диапазона 25–70 KiB, padding не добавлялся.
- Все десять сфер, включая утверждённый red, выведены одновременно при 160 CSS px. Пять обязательных пар проверены бок о бок.
- Chromium/Playwright: Chromium 160.0.8195.19 / 1.66.0.

| DPR | Физическое представление одного 160 CSS px изображения | Изображений палитры | Сравнительных пар | Горизонтальное переполнение |
|---:|---:|---:|---:|---|
| 2 | 320×320 | 10 | 5 | нет |
| 3 | 480×480 | 10 | 5 | нет |
| 4 | 640×640 | 10 | 5 | нет |

Проверка моделирует device pixel ratio в Chromium на статических WebP. Физические iOS/Android/Desktop устройства и Telegram WebView не тестировались. GitHub CI: [Push #306](https://github.com/dvpot/EnglishWords/actions/runs/50366316326) и [PR #307](https://github.com/dvpot/EnglishWords/actions/runs/50366332644) — оба success на candidate HEAD `1920462ac71bcd20db1a82b2778716c11830b3bc`.

## Gate

- Static Review: ACCEPT 9/9 по каждому точному SHA; см. Review выше.
- SHA-bound решение владельца: принято для всех девяти WebP; [таблица решения](B12_OWNER_DECISION.md).
- Импорт: 9/9. Файлы в `app/public/assets/vocabulary/` побайтно совпадают с reviewed WebP. Production manifest: 132 approved / 18 planned; прежние 123 approved rows и файлы сохранены.
- Независимый post-import Review ChatGPT: **ACCEPT 9/9**, зарегистрирован в [PR #2 comment 7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881) и дополнен [отчётом импорта B12](../../codex/reports/002b-b12-import.md).
- Animation gate: для B12 статический набор; animation candidates: **0**.
- B13 Numbers активирована владельцем; её новые кандидаты остаются вне production до отдельного Review и решения владельца. См. [B13 Review package](B13_REVIEW.md).

## Post-import Review — ACCEPT 9/9

18.12.2026 UTC. Владелец записал независимый ChatGPT post-import Review в [PR #2 comment 7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881), проверенный HEAD `ef6319f70c7937316ace9ef7a79c9593e77237c9`. Все девять candidate/production пар получены через GitHub base64 и совпали побайтно. При сравнении с pre-import HEAD `0598cc37f513398e4cd402945c9734a5217f8565` изменились только строки `ew-0122`–`ew-0130`; все 123 прежние approved rows остались без изменений, manifest — 132 approved / 18 planned. На проверенном HEAD успешны Push CI `50376449526` и PR CI `50376461772`.

Review использовал ранее проверенные candidate SHA, Git diff и равенство base64; SHA-256 бинарных файлов повторно не вычислялся, локальный `npm run check` на этой проверке не запускался. Физические устройства не тестировались. Это не меняет принятие B12 или её точных SHA. Владелец разрешил закрыть B12 в документации и активировать B13 Numbers; новые изображения B13 требуют собственного Review и отдельного SHA-bound решения владельца.
