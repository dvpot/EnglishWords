# Task 004B — контрольная точка SVG Animation Runtime

**Статус:** 004A R1–R4, 004B Review 7922572663 и Animated WebP Runtime замечания Review 7923757828 исправлены в `task/004-learning-modes`. SVG Runtime и B11 production wiring включены в PR #4. B11 import gate остаётся закрытым; независимый SHA-bound ACCEPT Review отсутствует.

## Исправления 004A R1–R4

1. После quiz selection и listening answer показываются все поля карточки: English, translation, IPA, примеры, poster и кнопки speech. До ответа они скрыты вместе с image/alt. Режимные переключения и rated-card state покрыты browser QA.
2. Summary запросы помечены generation token; старый ответ не может перезаписать новый, а после удаления прогресса summary запрашивается заново.
3. Аудирование разрешает только локальный голос en-US (`localService === true`). Обработаны async synthesis errors и исчезнувшие voices. Речь останавливается на смене режима, в summary, при document hide/pagehide и Mini App deactivation. Activation не возобновляет речь сам.
4. Проверены все 3,359 пар одного POS по 150 реальным карточкам, в обоих направлениях ответа. Заблокированы bathroom/room, do/make, get/take, go/walk, hear/listen, in/on, near/next to, say/speak, look/see. Fallback — только up/ew-0149 и down/ew-0150 в обоих направлениях.

## Runtime 004B

| Сцена | SHA-256 SVG | SHA-256 poster | Движение |
| --- | --- | --- | --- |
| clock / ew-0040 | `932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9` | `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b` | 400 ms после decode; 0→6° за 1000 ms; terminal hold 1000 ms; one-shot |
| three / ew-0133 | `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77` | `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e` | 400 ms после decode; три контура последовательно за 1200 ms; terminal hold 1200 ms; one-shot |

Runtime показывает approved статический poster первым, дожидается `img.decode()`, сверяет MIME/SHA и привязывает те же verified bytes к отображаемой image через Blob, затем ждёт согласованные 400 ms. Он проверяет локальный allowlist до строгого SVG DOM tag/attribute gate. Ошибка, reduced motion и stale fetch оставляют poster. Активна только одна сцена. Stop удаляет overlay; Replay запускает один новый проход по нажатию; Stop/Replay доступны keyboard focus. Скрытие страницы, pagehide, Telegram deactivation и переход в summary останавливают SVG. Возврат из hidden/deactivated состояния не возобновляет движение.

### Review 004B fixes

- Lifecycle gate проверяется в `activate`, после poster/network await, до fetch/mount и в `replay`; скрытие документа, `pagehide` и Telegram inactive блокируют запуск. Reactivation подготавливает только ручной Replay.
- Перед 400 ms delay сверяются dimensions, exact same-origin poster path, MIME и SHA фактически отдаваемых poster bytes; отображаемый poster заменяется Blob из тех же verified bytes.
- Добавлен глобальный checkbox «Разрешить анимации» с сохранением в `localStorage`; выключение сразу удаляет overlay и блокирует motion.
- Явный Stop сохраняется при повторном рендере той же карточки или смене режима. Новая карточка снимает эту блокировку.
- Переход reduced → no-preference не autoplay: появляется ручной Replay, который запускает один новый проход.

Движущиеся scene previews:

![Clock: движение стрелки 0–6 градусов](../../assets/animation-pilot/002c-b/v1/preview/gifs/clock.gif)

![Three: последовательное появление трёх контуров](../../assets/animation-pilot/002c-b/v1/preview/gifs/three.gif)

## Подготовка 004C без импорта

- Отдельная production schema: [`data/content/animated-webp-v1.schema.json`](../../data/content/animated-webp-v1.schema.json).
- Review record schema: [`codex/tasks/004c-b11-sha-review.schema.json`](../tasks/004c-b11-sha-review.schema.json).
- `npm run validate:animated-webp-import` подтверждает B11 manifest, текущие poster bytes, artwork, восемь source-frame и шесть variant SHA, размеры, кадры, timing, loop, q82 и бюджет.
- Importer требует `codex/reviews/004c-b11-animated-webp-sha-review.json`, который должен связывать текущий source manifest SHA `b231473860e1abddd1f5186498c14e9614e83eeae3430cf480e37e19f4e49737`, current static manifest SHA `902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1`, оба poster SHA, artwork/frame SHA и шесть WebP SHA. Review отсутствует, поэтому import gate закрыт. `data/content/animated-webp-v1.json` и шесть production WebP output файлов не созданы.
- Сохранены q82, нативные 512/768/1024 px без upscale, frame durations 400/500/600/1400 ms, one-shot transition 1500 ms и terminal hold 1400 ms. Static manifest/schema/validator не менялись.
- `app/src/animated-webp.js` подключён к `main.js` за exact SHA Review gate; проверяет и отображает Blob постера из SHA-верных bytes, SHA выбранного WebP variant, RIFF/ANMF metadata и decode. Request generation и Blob URL изолированы; видимый image mount предшествует `src`, Replay создаёт свежий decode и начинается с кадра 1.
- Запрос независимого SHA-bound Review подготовлен в [`004c-b11-animated-webp-review-request.md`](../reviews/004c-b11-animated-webp-review-request.md): шесть direct moving WebP links и полный binding SHA set. Тестовый `ACCEPT` fixture используется только unit/browser QA; production Review record отсутствует.

## Проверки предыдущего checkpoint 004B

- `npm run check` — **PASS**: 172/172 unit tests; server catalog и Telegram module validation; draft/release fixture builds; browser QA приложения, progress, learning modes, SVG Runtime и animation pilots. В SVG QA проверены реальное движение clock на 3° к 500 ms, три delay 0/400/800 ms, Stop/Replay, poster fallback при плохом SHA, reduced motion, visibility/deactivation, summary и stale card switch.
- `npm run validate:release` — **PASS**: 150 карточек, 150 статических ресурсов, 2 approved SVG animation rows.
- `npm run validate:animated-webp-import` — **PASS**: шесть candidates проверены; status `candidate-validated-import-gate-closed`, imported=false.
- Browser QA и unit tests не являются проверкой реального Telegram WebView, устройства или speech engine пользователя.

## Проверки исправлений 004B и новые preflight suites

- `npm exec --yes --package=node@26 -- npm run check` — **PASS**: 179/179 unit tests; regressions покрывают poster/blob binding, stale SHA/decode isolation, selected variant SHA и видимый frame 1 для autoplay/Replay; mobile Chromium matrix прошла 48 случаев.
- `npm exec --yes --package=node@26 -- npm run validate:release` — **PASS**: 150 entries, 150 static assets и 2 approved SVG animations.
- `npm run validate:release` под Node.js 26.15.1 — **PASS**: 150 entries, 150 static assets, 2 approved SVG animations.
- `npm run validate:animated-webp-import` внутри полного check — **PASS, gate closed**: 6 candidates validated, `imported=false`, production output отсутствует.
- `git diff --check` — **PASS**.
- Предыдущий CI exact HEAD `f397630be3323c3e9e138a86a13f2607a39b80f3` — **PASS**: Push #360 / PR #361. CI текущего HEAD будет указан в PR #4 после push.

Предыдущий checkpoint source commit: `26b35ad007995e1d2aa4b17bd157e21c38c2d246`. GitHub CI для предыдущего exact HEAD — PASS: [Push run #354](https://github.com/dvpot/EnglishWords/actions/runs/50868243549), [PR run #355](https://github.com/dvpot/EnglishWords/actions/runs/50868252228).

## Review R14/R15 — исправления итоговой контрольной точки

- SVG и Animated WebP poster Blob URL теперь имеют явного владельца. При Stop, page deactivation, замене карточки, clear и Replay pending owner возвращает исходный poster `src`, только если image всё ещё указывает на свой candidate URL; этот URL отзывается ровно один раз. Stale decode completion не может изменить новый Replay `src` или URL.
- В `scripts/release-content-validation.mjs` подключён Animated WebP import state. Vite передаёт optional production manifest, Review record и SHA exact Review bytes. Release validator блокирует Review-only state, orphan output, несоответствие review SHA и повреждённые WebP; после сборки payload validator повторно проверяет exact set и шесть output SHA.
- B14 SHA закреплённого `scripts/content-validation.mjs` сохранён без изменений: `5fe307445b596339995d75387f8ea5f31df1bb9d526417077ffeeda8bf332506`.
- `tests/poster-blob-ownership.test.mjs` покрывает Stop и page deactivation с Replay при незавершённой poster decode для обоих runtime. `tests/animated-webp-import.test.mjs` использует временную sandbox для полного ACCEPT Review/import, Review-only release, повреждённых bytes и orphan output; production B11 остаётся вне production.
- Актуальные `npm run check`, `npm run validate:release`, точный HEAD и CI сведены в [финальный checkpoint Task 004](004-final-checkpoint.md).
