# Ответ Codex на независимый Review 002C-A v2 — R5

Дата: 17.12.2026. Исправленный code head: `60220dc13ba1cc453af215b32f78c6cf67ebe9fb`.

Исходный [Review v2](002c-a-review-v2.md) принят как точечная задача: R1–R4 приняты независимым reviewer; R5 требовал синхронизировать CSS sprite `give` с длительностями `[300,350,450,1400]` мс и проверить реальные границы, terminal hold, stop и replay. Исходный Review оставлен без изменений.

## Изменения

- CSS sprite использует один-shot keyframes с offsets `0/12/26/44/100%`, что соответствует временным позициям `0/300/650/1100/2500` мс из manifest. Кадры 1–3 удерживаются соответственно 300, 350 и 450 мс; кадр 4 удерживается 1 400 мс и остаётся видимым после окончания.
- Preview получает полную длительность как сумму `sprite.frameDurationsMs`, без использования `raster.transitionDurationMs`.
- Browser QA сверяет `CSSAnimation` duration и keyframe offsets с manifest, выставляет Chromium animation time за 5 мс до и после каждой границы и проверяет индекс кадра, transform и screenshot SHA.
- QA проверяет совпадение terminal кадра на 2 500 и 3 000 мс. На 700 мс Stop возвращает approved poster и удаляет CSS animation. Replay начинается на первом кадре, проходит полный цикл длительностью 2 500 мс и удерживает конечное состояние.

## Покадровые артефакты

- [Кадр 1](../../assets/animation-pilot/v2/qa/sprite-timeline/give-frame-01.png)
- [Кадр 2 после 300 мс](../../assets/animation-pilot/v2/qa/sprite-timeline/give-frame-02.png)
- [Кадр 3 после 650 мс](../../assets/animation-pilot/v2/qa/sprite-timeline/give-frame-03.png)
- [Кадр 4 после 1 100 мс](../../assets/animation-pilot/v2/qa/sprite-timeline/give-frame-04.png)
- [Финальный кадр после завершения](../../assets/animation-pilot/v2/qa/sprite-timeline/give-frame-04-terminal.png)

Числовые offsets, границы, screenshot SHA и результаты stop/replay сохранены в [`browser-qa.json`](../../assets/animation-pilot/v2/qa/browser-qa.json). CSS animation payload и исходный comparison raster/sprite не менялись.

## Проверки и ограничения

`npm run check` успешно завершился на code head выше: 102/102 теста, content validation 150/150, validators v1/v2, baseline 82/82, draft build, browser QA v1/v2. v2 browser QA — 14 групп, 15 viewport samples, 9 DPR/размер samples, 0 browser errors. GitHub Actions CI на том же code head успешен: [push #161](https://github.com/dvpot/EnglishWords/actions/runs/50007144794), [PR #162](https://github.com/dvpot/EnglishWords/actions/runs/50007155822), Node.js 26.15.0.

Исправление затрагивает только dev preview, QA и документацию. Production manifest blob `3bd6e446cd138ade13106ef2bf7b3cfb5981cccc`, `app/public`, approved SHA, static gate и число 56 approved / 94 planned сохранены; новые кандидаты не импортированы. Физические устройства и Telegram WebView не проверялись; текущая проверка — Playwright Chromium.

**Статус:** R5 исправлен; ожидается повторный независимый Review по текущему HEAD PR #2. До Review и отдельного решения владельца не активировать 002C-B, не импортировать кандидаты, не выполнять merge/release/deploy.
