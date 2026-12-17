# Независимый Review — Task 002C-B SVG

Дата: 17.12.2026. Репозиторий: [dvpot/EnglishWords](https://github.com/dvpot/EnglishWords). PR #2 остаётся draft. Результат Review: **ACCEPT для обоих точных SVG-кандидатов**.

Проверены текущие файлы и SHA-256, связанные manifests, provenance, исходные иллюстрации, неизменённые production posters, сцены v2, fail-closed validator, browser QA и успешный CI на проверенном кодовом HEAD.

## Вывод по кандидатам

| Карточка | Candidate path / SHA-256 | Manifest SHA-256 | Provenance SHA-256 | Approved poster SHA-256 | Вывод |
|---|---|---|---|---|---|
| `ew-0040 clock` | `assets/animation-pilot/002c-b/v1/ew-0040-clock/clock-tick.svg` / `932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9` | `d464288db857553c46a1bc39405a2e461d0d535319c454ed719f5c171426795c` | `9f1a856527199ca28f92eba1c1d849ef2a8c70c625dcdb8130a99a7ee761a248` | `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b` | **ACCEPT** |
| `ew-0133 three` | `assets/animation-pilot/002c-b/v1/ew-0133-three/three-count.svg` / `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77` | `702984594de7576677310e17c684fa1af34ae57b59010f47d908b56324734bab` | `1b2e49481eff4058daafd110f16d21f059a8dddfd6c79b8ca9e6a634c7375d3f` | `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e` | **ACCEPT** |

Хеши candidate SVG, poster, manifests и provenance пересчитаны по фактическим GitHub-файлам и совпали со связанными данными до обновления статуса Review. После записи результата изменены только manifest status/approval и соответствующие manifest SHA в индексе и `SHA256SUMS`; SVG, poster и provenance байты не менялись.

## Проверенные свойства

- `clock`: одна красная секундная стрелка поворачивается вперёд на 6° за 1 000 мс вокруг оси `(256, 250)`, затем удерживает результат. Утверждённый poster сам не содержит красную секундную стрелку; overlay не дублирует нарисованную стрелку.
- `three`: последовательно появляются три мягких синих рамки вокруг трёх исходных яблок: 400 мс на каждую, начало с шагом 400 мс, общий переход 1 200 мс. Каждая рамка охватывает полный объект; яблоки не копируются и не сдвигаются. Это прямоугольные рамки, а не обводка силуэта яблока. Все три остаются в конечном состоянии; обратного хода и автоповтора нет.
- Визуально сверены portrait/landscape browser screenshots при CSS-размере карточки 240 px и DPR 3, плюс зафиксированная QA-матрица 160/200/240 CSS px, DPR 2/3/4 и семь viewport. Скриншоты показывают совмещение с poster без перекрытия соседних яблок или горизонтального overflow.
- В QA подтверждены poster-first с измеренной задержкой 415 мс, одна активная SVG-сцена, Stop/Replay, quiz reveal, reduced motion без загрузки SVG, прекращение при деактивации без автопродолжения, медленная и ошибочная загрузка с сохранением poster. Временные измерения совпадают с обоими manifests.
- Текущий validator фиксирует допустимые ID, пути, сцены, poster/source SHA, размеры, таймлайн и provenance. Для `three` он требует ровно три allowlisted группы/прямоугольника и ноль дополнительных кругов/линий; отрицательный тест проверяет добавление лишнего круга. Первоначально найденный пробел исправлен в commit `3e6e28a620b992b89e46b31205d1fd5e0bb8145a`; на проверенной версии дополнительных Critical/Important замечаний нет.
- Production static manifest SHA `035d94d51e643487c8c8dab33a2ef41f3a05eb0e254678fc00324da0b1dcd7cc`, состояние 56 approved / 94 planned и static release gate сохранены. Кандидаты находятся вне `app/public`.

## Проверки и ограничения

Browser QA: [browser-qa.json](../../assets/animation-pilot/002c-b/v1/qa/browser-qa.json), Chromium 160.0.8195.19 / Playwright 1.66.0, 10 групп проверок, 126 layout samples. На кодовом HEAD `4df67e8846053d6b48ee081fca96da5d145513e3` push CI run [50028640243](https://github.com/dvpot/EnglishWords/actions/runs/50028640243) и PR CI run [50028655518](https://github.com/dvpot/EnglishWords/actions/runs/50028655518) завершились успешно. На этом HEAD выполнены все CI-шаги, включая закреплённый Node.js, locked dependencies, Chromium и validate/build/tests.

Проверка была выполнена в эмулированном Chromium. Telegram WebView и реальные устройства не проверялись; это остаётся для Task 005. Текущий этап является dev-only candidate preview, а не production runtime integration.

## Решение и следующий шаг

Оба candidate SVG технически и визуально приняты для дальнейшего рассмотрения. Это заключение **не** является решением владельца об импорте. По каждому точному пути и SHA выше необходимо отдельное явное решение владельца; пока оно не принято, файлы остаются вне production. Не выполнять merge, release, deploy или публикацию в Telegram по результатам этого Review.


## Последующее решение владельца — 17.12.2026

После показа анимационных GIF-предпросмотров владелец одобрил оба точных SVG SHA из таблицы выше и их импорт. История решения и делегирование последующих SHA-bound animation reviews записаны в [решении владельца](../../docs/content/ANIMATION_OWNER_DECISION.md). Это дополнение не меняет исходный вывод независимого Review и не утверждает merge, release, deploy или публикацию в Telegram.


## Движущиеся предпросмотры

Для проверки непосредственно в GitHub добавлены GIF-файлы: [ew-0040 clock](../../assets/animation-pilot/002c-b/v1/preview/gifs/clock.gif) и [ew-0133 three](../../assets/animation-pilot/002c-b/v1/preview/gifs/three.gif). Они визуализируют движение и предназначены только для предпросмотра; Review и approval по-прежнему привязаны к исходным SVG SHA, указанным выше.
