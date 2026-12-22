# Task 004B/004C — технический план animation runtime

Статус: план 004B/004C принят владельцем после Review 004A (PR #4 comment 7920826886). Runtime, schema/validator/importer и mobile-first QA реализованы в PR #4. R14/R15 из Review 7925036585 исправлены и покрыты regressions; B11 production import остаётся закрыт до отдельного SHA-bound ACCEPT Review.

## Общие инварианты

- Утверждённые статические WebP остаются первичным постером и fallback. `data/content/assets-v1.json`, его статический валидатор и 150 утверждённых ресурсов не менять.
- Движение недоступно до раскрытия ответа. В режиме выбора и аудирования до ответа не должно быть подсказки в постере, alt/ARIA, аудио или динамике.
- Одновременно активна не более чем одна сцена; не загружать animation assets при старте и для неактивных карточек.
- Использовать только локальные пути из SHA-bound allowlist. Ошибка SHA, MIME, decode, allowlist или lifecycle оставляет статический постер. Никакого внешнего HTML/SVG/JS или удалённой загрузки.
- Уважать явную остановку, `prefers-reduced-motion`, скрытие/деактивацию приложения; после возврата не возобновлять автоматически.

## 004B — две принятые SVG-сцены

Ресурсы уже прошли visual Review и owner approval по точным SHA. Runtime разрешить только для этих пар poster/scene:

| ID | Scene / файл | SHA-256 сцены | Poster SHA-256 | Параметры |
| --- | --- | --- | --- | --- |
| `ew-0040` / clock | `assets/animations/ew-0040-clock.svg` | `932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9` | `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b` | delay 400 ms после poster decode; один проход 1000 ms; финальный кадр 1000 ms |
| `ew-0133` / three | `assets/animations/ew-0133-three.svg` | `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77` | `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e` | delay 400 ms после poster decode; последовательное выделение 1200 ms; финальный кадр 1200 ms |

Рекомендованная реализация:

1. После reveal отобразить утверждённый постер и дождаться успешного `img.decode()`.
2. На видимой активной карточке выдержать 400 ms. Затем получить только allowlisted SVG, сверить SHA-256 и строгий локальный markup gate. SHA mismatch, unsupported crypto или parse failure закрывают motion gate.
3. Преобразовать проверенный XML через `DOMParser`, добавить к root только runtime-class `.is-playing` и показать локальный blob. Не использовать `innerHTML`; SVG не берётся из каталога или пользовательских данных.
4. Ввести состояния `poster → delay → verify → playing → complete`; `Stop` возвращает постер и запрещает autoplay до нового действия, `Replay` начинает один проход по нажатию. Смена карточки отменяет fetch/timer и отзывает устаревший blob URL.
5. Любой скрытый документ, `pagehide`, Mini App deactivation, отключённая motion-настройка или reduced motion останавливает сцену; возврат оставляет постер.

Тесты: exact poster/scene SHA; испорченный SVG и запрет fetch вне allowlist; poster decode до 400 ms timer; одна сцена; stop/replay; reduced motion; visibility/deactivation; быстрый switch карточки и abort; отсутствие движения до reveal; сохранение финального состояния и static fallback.

## 004C — B11 Animated WebP `fast` / `slow`

Motion Review B11 — ACCEPT 2/2 ([Review](../reviews/002b-b11-animation-review.md)), но это не production import. Перед импортом на Task 004 HEAD повторно проверить manifest, постеры, все кадры и байты шести вариантов; записать отдельный SHA-bound Review и только после него открыть import gate.

| ID | Poster SHA-256 | 512 px SHA-256 | 768 px SHA-256 | 1024 px SHA-256 |
| --- | --- | --- | --- | --- |
| `ew-0117` / fast | `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95` | `2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f` | `90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa` | `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` |
| `ew-0118` / slow | `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a` | `6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48` | `d93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830` | `5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec` |

Сохранять параметры B11 Review и решения владельца:

- q82; только нативные 512/768/1024 px варианты из общего мастера, без upscale;
- четыре кадра 400/500/600/1400 ms, transition 1500 ms, terminal hold 1400 ms, один проход;
- autoplay delay 400 ms только после decode постера и только для активной видимой карточки;
- выбор наименьшего source, покрывающего `max(CSS width, CSS height) × DPR`; при результате выше 1024 использовать 1024 без увеличения;
- использовать уже принятый production poster по точному SHA. Кандидатные постеры повторно не копировать и не менять.

Отдельные артефакты: schema и validator для Animated WebP, importer с dry-run и идемпотентностью, проверка frame count/durations/loop/dimensions/bytes/SHA/provenance, отдельный animation manifest и runtime wiring. Не расширять static schema/validator, не импортировать GIF и не добавлять draft frames в release payload.

### Подготовленный gate 004C

- Production schema: [`data/content/animated-webp-v1.schema.json`](../../data/content/animated-webp-v1.schema.json). SHA Review record schema: [`codex/tasks/004c-b11-sha-review.schema.json`](004c-b11-sha-review.schema.json).
- `npm run validate:animated-webp-import` проверяет текущие candidate bytes и работает без import. `npm run assets:import:animated-webp` требует файл `codex/reviews/004c-b11-animated-webp-sha-review.json`; отсутствующий Review завершает import с отказом до записи файлов. `--dry-run` также требует этот Review.
- Обязательные bindings Review: текущий B11 animation manifest SHA `b231473860e1abddd1f5186498c14e9614e83eeae3430cf480e37e19f4e49737`, scene config SHA, текущий static manifest SHA, оба poster SHA, оба source artwork SHA, восемь frame SHA и шесть Animated WebP SHA. Для исходного artwork и каждого растра importer повторно сверяет SHA/bytes и декодированные metadata перед планированием output.
- Текущий static manifest SHA — `902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1`. Исторический baseline внутри B11 v1 манифеста отличается; importer проверяет current static manifest напрямую и требует отдельный Review, который охватывает его актуальный SHA. Два production posters остаются утверждёнными и сверяются по точным SHA.
- Схемы и код не создают import manifest или output binaries сами по себе. В текущем дереве Review record, `data/content/animated-webp-v1.json` и шесть production WebP файлов отсутствуют.

Production wiring подключает `app/src/animated-webp.js` к `main.js` через optional production manifest и Review imports; до появления отдельного ACCEPT record resolver закрыт. Runtime перед autoplay сверяет poster bytes, создаёт отображаемую image из проверенного Blob, делает generation guard после каждого async этапа, связывает per-playback Blob URL с конкретным запросом, проверяет SHA именно выбранного варианта и монтирует свежую image в видимый overlay до назначения `src`. Browser QA с тестовой фикстурой доказывает видимый первый кадр при autoplay и Replay; фикстура не является Review и не открывает production gate.

SHA fast 1024 `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` содержит 64 hex-символа и совпадает с SHA-256 candidate bytes; manifest, review-decision, runtime allowlist, обе schema, план и оба Review packet содержат одинаковое значение.

Подготовлен [пакет независимого Review](../reviews/004c-b11-animated-webp-review-request.md): шесть прямых ссылок на движущиеся WebP и полный набор binding SHA. Пока отдельный Review record отсутствует, production manifest и output files не созданы; importer закрыт.

Тесты также покрывают pending poster decode при Stop, page deactivation и Replay в обоих runtime. Release wrapper передаёт manifest/Review/review SHA в проверку import state; release payload повторно сверяет exact Review bytes и все шесть output SHA. Временная test sandbox проверяет accepted state, Review-without-import, orphan outputs и corrupt bytes, не записывая B11 в production.

## Результат 004D

Матрица mobile-first 48/48 выполнена: четыре portrait viewport, два landscape, DPR 1–4, light/dark preference, reveal/privacy, poster/controls, короткий viewport и медленный stale media. Playwright Chromium не заменяет физическое устройство или Telegram WebView QA. Полные локальные проверки и exact HEAD CI записаны в [контрольной точке Task 004](../reports/004-final-checkpoint.md).
