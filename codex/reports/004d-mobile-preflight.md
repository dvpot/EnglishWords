# Task 004D — mobile-first Chromium preflight

**Статус:** automated mobile-first preflight прошёл. Это browser QA на локальном Vite/Chromium; Telegram WebView, физические safe-area insets, native keyboard и реальная платформенная lifecycle здесь не проверяются.

## Матрица

`npm run task:004:mobile-qa` прогнал приложение с mock Telegram endpoints на каждом сочетании viewport, DPR и системной темы:

| Ориентация | CSS viewport | DPR | Темы |
| --- | --- | --- | --- |
| Portrait | 320×568 | 1–4 | light / dark |
| Portrait | 360×640 | 1–4 | light / dark |
| Portrait | 390×844 | 1–4 | light / dark |
| Portrait | 430×932 | 1–4 | light / dark |
| Landscape | 844×390 | 1–4 | light / dark |
| Landscape | 932×430 | 1–4 | light / dark |

Всего **24 viewport×DPR×theme cases**. Во всех 24 `scrollWidth` совпал с доступной шириной, horizontal overflow не найден.

Проверены следующие состояния:

- выбор ответа до reveal: нет poster/animation request, пусты поля ответа и нет image alt, раскрывающего слово;
- после reveal: poster отображается, SVG начинает один проход, Stop/Replay имеют высоту 44 px и помещаются по ширине;
- `viewport-fit=cover` и CSS padding используют safe-area env с минимумом 8/12 px;
- уменьшенная до 320 px высота viewport: кнопка Stop остаётся доступна после прокрутки, горизонтального overflow нет;
- задержка clock SVG 900 ms плюс быстрый переход на карточку three: stale clock response не монтируется поверх новой карточки.

SVG Runtime browser QA отдельно проверяет mismatch реальных poster bytes, повреждённый scene SHA, reduced motion, глобальный toggle и Stop/Replay. Animated WebP browser QA проверяет все шесть B11 файлов, декодирование и source selection для DPR 1–4.

## Ограничения

- Chromium не моделирует настоящие системные safe-area insets и клавиатуру Telegram; короткая высота — только viewport resize analogue.
- Системная тема проверялась как browser preference; полноценная тёмная тема приложения отдельно не реализована и не заявляется.
- Нужны отдельные device/Telegram WebView проверки для keyboard, safe areas, page lifecycle, real speech и production identity/privacy gates.

## Регрессионные проверки

- `npm run check` — **PASS** под Node.js 26.15.1; 176/176 unit tests. В suite входят SVG Runtime regression, все шесть B11 candidate validations/runtime QA, эта 24-case mobile matrix и существующие app/progress/learning/animation browser checks.
- `npm run validate:release` — **PASS**: 150 entries, 150 static assets и 2 approved SVG animations.
- `npm run validate:animated-webp-import` — **PASS, import gate closed**: 6 candidates, `imported=false`; production Animated WebP manifest/output не созданы.
- Push/PR CI source commit `60bcaae27392c655f502e74cecae2fd300b81aa6` — **PASS**: [Push run #358](https://github.com/dvpot/EnglishWords/actions/runs/50875564510), [PR run #359](https://github.com/dvpot/EnglishWords/actions/runs/50875577666). Финальный exact-head CI после документального уточнения будет указан в PR #4.
