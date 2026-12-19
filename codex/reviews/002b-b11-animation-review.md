# B11 — независимый Review motion-кандидатов

**Результат:** ACCEPT 2/2 в пределах делегирования из [решения владельца](../../docs/content/ANIMATION_OWNER_DECISION.md).
**Точный проверенный HEAD:** `ac2c13eb991cdae6b504b9b0aa30a12cd527a012`.
**Дата:** 18.12.2026.
**Ревьюер:** независимый ChatGPT Review.

Проверены фактические GIF previews, Animated WebP варианты, manifest, scene config, SHA bindings, poster fallback и browser QA. Это отдельное motion-решение; оно не утверждает статические posters и не разрешает motion import без SHA-bound owner approval соответствующего poster и прохождения import gate.

## `ew-0117 fast` — ACCEPT

Поезд смещается вправо на 48 px при исходном мастере 1024 px за 1500 мс; затем финальный кадр удерживается 1400 мс. Один проход, без обратного движения.

- Poster: [`review-webp/ew-0117.webp`](../../assets/batches/B11/v1/review-webp/ew-0117.webp), SHA-256 `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95`.
- Движущееся preview: [ew-0117-fast.gif](../../assets/batches/B11/v1/animation/preview/ew-0117-fast.gif), SHA-256 `0b4e91a1d9901d555c1f2069f04eb7996baa4d6b94d997af391be40d1485cbc8`.
- Scene config SHA-256: `6e129b082cc9e1b9cd88880e86a23bb5fa0b53bd6aa73b002fa966707930ab05`.

| Animated WebP q82 | Bytes | SHA-256 |
| --- | ---: | --- |
| [512 px](../../assets/batches/B11/v1/animation/webp/ew-0117-512-q82-one-shot.webp) | 34 164 | `2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f` |
| [768 px](../../assets/batches/B11/v1/animation/webp/ew-0117-768-q82-one-shot.webp) | 53 810 | `90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa` |
| [1024 px](../../assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp) | 72 104 | `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` |

## `ew-0118 slow` — ACCEPT

Черепаха смещается вправо на 24 px при исходном мастере 1024 px за 1500 мс; затем финальный кадр удерживается 1400 мс. Один проход, короткая статическая подсказка сохранена.

- Poster: [`review-webp/ew-0118.webp`](../../assets/batches/B11/v1/review-webp/ew-0118.webp), SHA-256 `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a`.
- Движущееся preview: [ew-0118-slow.gif](../../assets/batches/B11/v1/animation/preview/ew-0118-slow.gif), SHA-256 `6898165baefd0c4fbdd2f7784650a97d9dac1a905370771ed0a8e033cf6fc791`.
- Scene config SHA-256: `6e129b082cc9e1b9cd88880e86a23bb5fa0b53bd6aa73b002fa966707930ab05`.

| Animated WebP q82 | Bytes | SHA-256 |
| --- | ---: | --- |
| [512 px](../../assets/batches/B11/v1/animation/webp/ew-0118-512-q82-one-shot.webp) | 44 400 | `6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48` |
| [768 px](../../assets/batches/B11/v1/animation/webp/ew-0118-768-q82-one-shot.webp) | 70 260 | `d93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830` |
| [1024 px](../../assets/batches/B11/v1/animation/webp/ew-0118-1024-q82-one-shot.webp) | 94 668 | `5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec` |

Все шесть Animated WebP имеют четыре кадра с длительностями 400/500/600/1400 мс и один проход. Browser QA подтвердил poster-first с задержкой 400 мс, Stop/Replay, static fallback, reduced motion, скрытие/деактивацию, quiz/reveal, одну активную сцену и единственный raster-fetch для нужного DPR. Обновлённые mid/final screenshots различаются по SHA: fast `fc683e0acf83f96cad7d93b1668a20f8d8b324da616e1b364bd8e481b85e3096` / `3fcbc4103d71fbb7f247115e4111fce6b05e880503473d2416cca0a572d9a585`; slow `6fa0908fa7166b0917169ffc8838e96b6f20f436f113d0a29f1a3a7ff7c071f4` / `d41b2d9910181bc5f6543c6c1c8b8cfd7b98ec219d0aa3f5c1a7a427cae8f2f8`.

При 160 CSS px перемещение turtle сдержанное, но различимо при просмотре движения; статическая сцена остаётся основным смысловым сигналом. GIF — только review previews. QA выполнен в dev-only Chromium/Playwright, это не интеграция приложения; физические устройства и Telegram WebView не проверялись.

**Следующий gate:** motion Review принят, но импорт обоих Animated WebP ожидает owner approval соответствующих poster SHA из [B11_OWNER_DECISION.md](../../docs/content/B11_OWNER_DECISION.md) и штатный import gate. `full/empty` остаются static-only.
