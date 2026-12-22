# Task 004C — пакет для SHA-bound Review Animated WebP B11

**Статус:** независимый SHA-bound Review — `ACCEPT` 23/23 ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)). Авторитетная [Review record](004c-b11-animated-webp-sha-review.json) закреплена за `reviewedHead` `99dba5aa714364d5d52848f1faa89fe674db2535` и добавлена commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926`. Этот Markdown остаётся описанием кандидатов и пакета, а не машинным Review record.

Проверяемые кандидаты `fast` / `ew-0117` и `slow` / `ew-0118`:

- [fast, 512 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0117-512-q82-one-shot.webp)
- [fast, 768 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0117-768-q82-one-shot.webp)
- [fast, 1024 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp)
- [slow, 512 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0118-512-q82-one-shot.webp)
- [slow, 768 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0118-768-q82-one-shot.webp)
- [slow, 1024 px — Animated WebP](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/webp/ew-0118-1024-q82-one-shot.webp)

Ссылки закреплены на commit `ac2c13eb991cdae6b504b9b0aa30a12cd527a012`, где лежат кандидаты; SHA ниже дополнительно сверяются с текущими байтами. Дополнительные движущиеся сравнения: [fast, GIF preview](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/preview/ew-0117-fast.gif) и [slow, GIF preview](https://raw.githubusercontent.com/dvpot/EnglishWords/ac2c13eb991cdae6b504b9b0aa30a12cd527a012/assets/batches/B11/v1/animation/preview/ew-0118-slow.gif). GIF — только визуальные previews, их нельзя импортировать.

## Переносимый пакет визуального Review

[Скачать пакет](004c-b11-final-review-bundle.zip) — шесть оригинальных Animated WebP, 24 декодированных display-frame PNG, шесть движущихся GIF-preview, два contact sheet и source context. Встроенный полный manifest содержит 23 исходные SHA-256 привязки и SHA всех материалов пакета; он закреплён за implementation HEAD `93a79edc79a7babc0abceedcc6acb1d495f54f31`. Для проверки самого архива: [SHA-256](004c-b11-final-review-bundle.zip.sha256).

Пакет был подготовлен для независимой визуальной приёмки по запросу [comment 7926451201](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7926451201). Он не является Review record и не содержит решения; итог `ACCEPT` хранится отдельно в JSON record выше.

## SHA-256, необходимые для Review

| Роль | Путь | Байты | SHA-256 |
| --- | --- | ---: | --- |
| Candidate manifest | `assets/batches/B11/v1/animation/manifest.json` | 12088 | `b231473860e1abddd1f5186498c14e9614e83eeae3430cf480e37e19f4e49737` |
| Scene config | `assets/batches/B11/v1/animation/scene-config.json` | 2816 | `6e129b082cc9e1b9cd88880e86a23bb5fa0b53bd6aa73b002fa966707930ab05` |
| Current static manifest | `data/content/assets-v1.json` | 120594 | `902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1` |
| fast approved poster | `app/public/assets/vocabulary/ew-0117.webp` | 7804 | `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95` |
| fast B11 poster source | `assets/batches/B11/v1/review-webp/ew-0117.webp` | 7804 | `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95` |
| fast source artwork | `assets/batches/B11/v1/master/ew-0117.png` | 271491 | `e634ded78ce3926aebb3f078dce6463de83d0341c9a3bd9d40c9cbfc637d3f70` |
| fast frame 1 | `assets/batches/B11/v1/animation/frames/ew-0117/512/frame-01.png` | 60357 | `c231c6a271fc071363fbf19bc28003e6e2265999732b917c91b7e0155d9683a0` |
| fast frame 2 | `assets/batches/B11/v1/animation/frames/ew-0117/512/frame-02.png` | 60373 | `3075e7841f2d23451697e8cc87c3e5723e730f4e0b6834f1f5c30c0808908d0c` |
| fast frame 3 | `assets/batches/B11/v1/animation/frames/ew-0117/512/frame-03.png` | 60392 | `14562e5939847c3b7a89424e74145cd2d6dddaf8c2f439fe998bc17709a35d8f` |
| fast frame 4 | `assets/batches/B11/v1/animation/frames/ew-0117/512/frame-04.png` | 60409 | `d5d6c553c90d39de0a889205c6e819527bd5260ea4bdd2ea9f9d542876bc8221` |
| fast 512 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0117-512-q82-one-shot.webp` | 34164 | `2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f` |
| fast 768 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0117-768-q82-one-shot.webp` | 53810 | `90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa` |
| fast 1024 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp` | 72104 | `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` |
| slow approved poster | `app/public/assets/vocabulary/ew-0118.webp` | 10496 | `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a` |
| slow B11 poster source | `assets/batches/B11/v1/review-webp/ew-0118.webp` | 10496 | `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a` |
| slow source artwork | `assets/batches/B11/v1/master/ew-0118.png` | 343619 | `1740522aa0cf3b77f4bbe2dc7f50c5abc41b720e280a44fab4dd1ebbbc8ee0c8` |
| slow frame 1 | `assets/batches/B11/v1/animation/frames/ew-0118/512/frame-01.png` | 84295 | `26e0a5fab084ad0e66ec288d426bf0582ae59d60922f5e271eba514edc00d566` |
| slow frame 2 | `assets/batches/B11/v1/animation/frames/ew-0118/512/frame-02.png` | 84305 | `547efc9d2ffc7cb1c517844c7a0668b5296d0610a94db28b49228a84c9fbb2e0` |
| slow frame 3 | `assets/batches/B11/v1/animation/frames/ew-0118/512/frame-03.png` | 84305 | `40d2a06a13559774ef3f2e778d9a3ee8f7f879bc851f9f801e291275fe5d60b9` |
| slow frame 4 | `assets/batches/B11/v1/animation/frames/ew-0118/512/frame-04.png` | 84311 | `ff52bca64e2b25073cdeb2aea9791c18ec7ea4f91353a7e4f1e31c60a57512ad` |
| slow 512 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0118-512-q82-one-shot.webp` | 44400 | `6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48` |
| slow 768 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0118-768-q82-one-shot.webp` | 70260 | `d93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830` |
| slow 1024 px Animated WebP | `assets/batches/B11/v1/animation/webp/ew-0118-1024-q82-one-shot.webp` | 94668 | `5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec` |

Повторно подтверждены все шесть вариантов: q82, нативные 512/768/1024 px, 4 кадра длительностью 400/500/600/1400 ms, loop count 1, общий playback 2900 ms, transition 1500 ms и terminal hold 1400 ms. Выбор runtime source — минимальный размер, покрывающий `max(CSS width, CSS height) × DPR`, с потолком 1024 px.

## Gate

- Review schema: [`004c-b11-sha-review.schema.json`](../tasks/004c-b11-sha-review.schema.json).
- Независимая SHA-256 проверка подтвердила 23/23 bindings; record содержит шесть candidate hashes и `reviewedHead` выше.
- `npm run assets:import:animated-webp` выполнен через существующий importer. Созданы `data/content/animated-webp-v1.json` и шесть файлов в `app/public/assets/animations/webp/`.
- `npm run validate:animated-webp-import` подтвердил `sha-bound-import-validated`, точный digest Review bytes и все шесть production SHA. Release validation и payload validation также прошли.
- Runtime в production `main.js` по-прежнему fail-closed, если imported manifest или SHA-bound record отсутствует либо расходится. Ссылки на candidate bytes закреплены на commit выше.
