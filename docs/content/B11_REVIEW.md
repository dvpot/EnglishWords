# B11 — кандидаты на независимый Review

Пакет содержит четыре статических WebP `ew-0117`–`ew-0120` и два отдельных motion-кандидата для `fast` и `slow`. Статические WebP утверждены владельцем по четырём точным SHA и импортированы побайтно; production manifest теперь содержит 123 approved / 27 planned. Независимый static Review принял 4/4, делегированный animation Review — 2/2 на candidate HEAD `ac2c13eb991cdae6b504b9b0aa30a12cd527a012`. Animated WebP остаются вне `app/public`: текущая production schema и валидатор принимают для анимаций только SVG; поддержка этого формата требует отдельной разработки.

## Статические кандидаты

Каждый preview — фактический review WebP 512×512. Нажмите на изображение, чтобы открыть оригинальный файл.

### ew-0117 — fast / быстрый

[![ew-0117 fast — WebP 512×512](../../assets/batches/B11/v1/review-webp/ew-0117.webp)](../../assets/batches/B11/v1/review-webp/ew-0117.webp)

Скорый поезд с короткими линиями движения. Файл: [ew-0117.webp](../../assets/batches/B11/v1/review-webp/ew-0117.webp) · 7 804 bytes · SHA-256: `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95`.

### ew-0118 — slow / медленный

[![ew-0118 slow — WebP 512×512](../../assets/batches/B11/v1/review-webp/ew-0118.webp)](../../assets/batches/B11/v1/review-webp/ew-0118.webp)

Черепаха с короткой подсказкой движения. Файл: [ew-0118.webp](../../assets/batches/B11/v1/review-webp/ew-0118.webp) · 10 496 bytes · SHA-256: `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a`.

### ew-0119 — full / полный

[![ew-0119 full — WebP 512×512](../../assets/batches/B11/v1/review-webp/ew-0119.webp)](../../assets/batches/B11/v1/review-webp/ew-0119.webp)

Стакан той же формы, заполненный водой почти до края. Файл: [ew-0119.webp](../../assets/batches/B11/v1/review-webp/ew-0119.webp) · 6 374 bytes · SHA-256: `aded5b19598cb5a8e8c65f20b8b319104b7f2cec02ea2e218934d60031cc2e0d`.

### ew-0120 — empty / пустой

[![ew-0120 empty — WebP 512×512](../../assets/batches/B11/v1/review-webp/ew-0120.webp)](../../assets/batches/B11/v1/review-webp/ew-0120.webp)

Тот же стакан без воды. Файл: [ew-0120.webp](../../assets/batches/B11/v1/review-webp/ew-0120.webp) · 5 020 bytes · SHA-256: `bc05d09ee568f97a966c1bd9151eb6a3a54c7621008f278f7a1a0f0b9a40bf24`.

### Сверка пар

Обе пары были просмотрены в Chromium при 160 CSS px; скриншоты доступны отдельно: [fast / slow](../../assets/batches/B11/v1/qa/pair-fast-slow-160.png) и [full / empty](../../assets/batches/B11/v1/qa/pair-full-empty-160.png). У fast поезд и линии движения задают большую скорость, у slow черепаха и малый шаг поддерживают медленное движение. Full/empty показывают один и тот же стакан; отличается наличие воды. Статика и анимация рассматриваются как самостоятельные gates.

## Motion-кандидаты: отдельный Review

GIF ниже — только движущиеся review-превью. Кандидатные файлы для возможного использования — Animated WebP q82 в размерах 512, 768 и 1024 px; GIF не является production-форматом. Motion-файлы остаются вне `app/public`, не подключены к runtime и привязаны к точным SHA своих статических poster-кандидатов.

### ew-0117 — fast

![Предпросмотр движения fast](../../assets/batches/B11/v1/animation/preview/ew-0117-fast.gif)

Весь поезд плавно перемещается вправо на 48 px в исходном масштабе за 1 500 ms; затем финальный кадр удерживается 1 400 ms. Цикл одноразовый. Poster SHA-256: `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95`.

| Размер | Animated WebP | Bytes | SHA-256 |
| ---: | --- | ---: | --- |
| 512 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0117-512-q82-one-shot.webp) | 34 164 | `2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f` |
| 768 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0117-768-q82-one-shot.webp) | 53 810 | `90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa` |
| 1024 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp) | 72 104 | `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` |

### ew-0118 — slow

![Предпросмотр движения slow](../../assets/batches/B11/v1/animation/preview/ew-0118-slow.gif)

Черепаха плавно перемещается вправо на 24 px в исходном масштабе за 1 500 ms; затем финальный кадр удерживается 1 400 ms. Короткая статическая подсказка движения сохранена, цикл одноразовый. Poster SHA-256: `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a`.

| Размер | Animated WebP | Bytes | SHA-256 |
| ---: | --- | ---: | --- |
| 512 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0118-512-q82-one-shot.webp) | 44 400 | `6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48` |
| 768 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0118-768-q82-one-shot.webp) | 70 260 | `d93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830` |
| 1024 | [файл](../../assets/batches/B11/v1/animation/webp/ew-0118-1024-q82-one-shot.webp) | 94 668 | `5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec` |

### Разделение gates и ограничения

- **Статика:** owner decision по точным SHA сохранён в [B11_OWNER_DECISION.md](B11_OWNER_DECISION.md). Штатный importer успешно проверил и импортировал все четыре WebP; повторный запуск подтвердил идемпотентность. Post-import Review отдельно сверяет production-копии с кандидатами.
- **Анимация:** независимый ChatGPT Review принял оба motion-кандидата; статические posters утверждены и импортированы. Animated WebP пока не подключаются к production: `data/content/animations-v1.schema.json` допускает SVG, а runtime не поддерживает проверенный путь импорта для Animated WebP. Сами кандидаты остаются вне `app/public`, пока отдельное задание не добавит формат, fail-closed валидацию и runtime QA.
- `full` и `empty` остаются static-only; анимационные файлы для них не создавались.
- Chromium 160.0.8195.19 / Playwright 1.66.0 проверили preview-контроллер, poster-first задержку 400 ms, Stop/Replay, reduced motion, скрытую вкладку, quiz/reveal, fallback, выбор 512/768/1024 и максимум одну активную сцену. Это development-only browser QA, не интеграция приложения.
- Физические iOS/Android устройства и Telegram WebView не проверялись.

Полная provenance, manifest, воспроизводимые QA-скрипты, screenshots и результаты находятся в [`assets/batches/B11/v1/`](../../assets/batches/B11/v1/). Static verdict по точным SHA: [B11 static Review](../../codex/reviews/002b-b11-static-review.md); отдельный motion verdict и SHA: [B11 animation Review](../../codex/reviews/002b-b11-animation-review.md). Static owner decision записывается в [B11_OWNER_DECISION.md](B11_OWNER_DECISION.md).
