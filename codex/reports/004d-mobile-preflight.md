# Task 004D — mobile-first Chromium preflight

**Статус:** локальная Chromium матрица 48/48 прошла на текущих изменениях Task 004. Это browser QA с mock Telegram endpoints; физические safe-area insets, native keyboard и настоящий Telegram WebView/device lifecycle здесь не моделируются.

## Матрица

`npm run task:004:mobile-qa` проверил каждую комбинацию шести CSS viewport, DPR 1–4 и двух системных `prefers-color-scheme` значений. В каждом случае приложение прошло полный flow до reveal, все значения `scrollWidth` совпали с шириной viewport.

| Ориентация | CSS viewport | DPR | System color-scheme preference | Сочетаний |
| --- | --- | --- | --- | ---: |
| Portrait | 320×568 | 1, 2, 3, 4 | light, dark | 8 |
| Portrait | 360×640 | 1, 2, 3, 4 | light, dark | 8 |
| Portrait | 390×844 | 1, 2, 3, 4 | light, dark | 8 |
| Portrait | 430×932 | 1, 2, 3, 4 | light, dark | 8 |
| Landscape | 844×390 | 1, 2, 3, 4 | light, dark | 8 |
| Landscape | 932×430 | 1, 2, 3, 4 | light, dark | 8 |
| **Итого** | **6 viewports** | **4 DPR** | **2 значения** | **48** |

Light/dark в этой матрице — эмулированное системное предпочтение, приложение не реализует и не заявляет dark theme.

## Проверенные состояния

- До ответа скрыты poster, перевод, английское слово и alt; не выполняются SVG fetches.
- После reveal показываются approved poster, one-shot SVG и Stop/Replay controls. Горизонтального overflow нет; кнопки помещаются по ширине и имеют touch height не менее 40 px.
- В каждом из 48 случаев до и после reveal проверено, что `scrollWidth === clientWidth`.
- На 320×320 viewport после resize Stop остаётся доступен прокруткой, overflow отсутствует.
- Медленный запрос clock с переходом на three не может смонтировать stale media поверх новой карточки.
- Отдельные SVG QA проверяют отображение poster из проверенного Blob SHA, lifecycle, reduced motion, глобальную настройку и Stop/Replay.
- Animated WebP QA проверяет все шесть candidate bytes и выбранный variant SHA, байтовую привязку отображаемого poster, поколения/Blob URL, первый видимый кадр при autoplay и Replay. Эти тесты используют in-memory Review fixture; он не открывает production import gate.

## Регрессионные проверки

- `npm exec --yes --package=node@26 -- npm run check` — **PASS**; 179/179 unit tests, валидаторы и build/browser suites, включая SVG Runtime, Animated WebP Runtime и полную 48-case матрицу.
- `npm exec --yes --package=node@26 -- npm run validate:release` — **PASS**: 150 entries, 150 статических ресурсов, 2 утверждённые SVG-анимации.
- `npm run validate:animated-webp-import` внутри `check` — **PASS, gate closed**: шесть кандидатов валидны, `imported=false`, production manifest и шесть production output файлов отсутствуют.
- Проверки Push/PR CI для финального exact HEAD будут зафиксированы в описании PR #4 после завершения прогонов.

## Финальный checkpoint Task 004

Полный `npm run check` под Node.js 26 прошёл с 184/184 unit tests, включая четыре poster ownership regressions и Animated WebP release import gate; browser QA повторно прошла 48/48 mobile combinations. `npm run validate:release` прошёл с 150 entries, 150 static assets, 2 SVG animations и закрытым B11 import gate (`0` imported WebP variants). Точный HEAD и Push/PR CI доступны из [контрольной точки Task 004](004-final-checkpoint.md) и [PR #4 checks](https://github.com/dvpot/EnglishWords/pull/4/checks).

## Ограничения

- Chromium не моделирует настоящие safe-area insets и клавиатуру Telegram; resize до 320 px — только analogue короткой высоты.
- Системное цветовое предпочтение тестируется отдельно; это не проверка готовой тёмной темы.
- До физического устройства/Telegram WebView остаются keyboard, safe-area, platform lifecycle, реальный speech и production privacy/account-switch QA.
