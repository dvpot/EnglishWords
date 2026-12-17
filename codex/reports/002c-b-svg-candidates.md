# Task 002C-B — кандидатные SVG для clock и three

Дата: 17.12.2026. Ветка: `task/002-content-production`. База этой работы: `533569f9522b811546e987cfc5715308cfd3f211`.

## Результат

Подготовлены два прозрачных SVG-overlay по уже проверенным сценам `clock-tick-v2` и `three-count-v2`. Они накладываются только на существующий approved poster; растровые постеры не копировались, не редактировались и не кодировались заново.

| ID | Candidate SHA-256 | Размер | Approved poster SHA-256 | Manifest SHA-256 | Provenance SHA-256 |
|---|---|---:|---|---|---|
| `ew-0040 clock` | `932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9` | 792 B | `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b` | `97882fcd6926ed1e05f46e4c5813255ba80a2faeb843dbdb983130365646f878` | `9f1a856527199ca28f92eba1c1d849ef2a8c70c625dcdb8130a99a7ee761a248` |
| `ew-0133 three` | `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77` | 1,467 B | `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e` | `be5c6e9345fd1ba662464e13dc2624b10d18f94936a15001a5628ae14913571a` | `1b2e49481eff4058daafd110f16d21f059a8dddfd6c79b8ca9e6a634c7375d3f` |

Файлы лежат в [каталоге 002C-B v1](../../assets/animation-pilot/002c-b/v1/README.md), отдельно для каждого кандидата: SVG, manifest, provenance и `SHA256SUMS`. Общий индекс связывает точные пути и SHA. Сводная схема и [fail-closed валидатор](../../scripts/validate-animation-candidates.mjs) проверяют allowlisted ID/scene, манифест, происхождение, approved poster и исходный artwork, timeline, пути, отсутствие symlink, содержимое SVG и все SHA bindings.

## Семантика сцен

- `clock`: красная секундная стрелка проходит вперёд ровно 6° от закреплённой оси `(256, 250)` за 1 секунду. Контрольные значения каждые 250 мс: `0° → 1.5° → 3° → 4.5° → 6°`. Конечное положение остаётся; обратного движения и автоматического цикла нет.
- `three`: исходные три яблока не перемещаются и не дублируются. Три целых контура мягко появляются слева направо с шагом 400 мс; каждый переход длится 400 мс, весь вход — 1,200 мс. Все три контура остаются видны в конце, мигания нет.
- Постер декодируется первым; активная сцена загружается после задержки 400 мс. Browser preview и QA ограничены одной выбранной локальной сценой. Stop удаляет overlay и показывает тот же approved poster; Replay монтирует overlay заново с первого состояния. Ошибка загрузки оставляет poster.
- Reduced motion сохраняет только постер; скрытие/деактивация очищает анимацию без автоматического продолжения. Quiz не загружает сцену до раскрытия ответа. Управляющие кнопки имеют touch area не меньше 44 CSS px.

## Проверки

Среда: Node.js `v24.24.0`, npm `11.21.3`, Playwright `1.66.0`, Chromium `160.0.8195.19`.

- `npm run check` — выполнен успешно: 105/105 тестов, draft content validation 150/150, animation pilot v1/v2 и новый SVG validator, legacy baseline, воспроизводимая draft-сборка и Browser QA. CI-команда 002C-B выполнила 10 браузерных групп, 126 мобильных samples.
- `npm run validate:animation-candidates` — успешно; обе записи, происхождение, approved posters и точные SHA связаны.
- `npm run pilot:animation:002c-b:qa` — успешно; Chromium подтвердил постер-first задержку 409 мс, переходы `clock` и `three` на временных границах, конечное состояние, Stop/Replay, reduced motion, hidden/return, медленную/ошибочную загрузку и quiz reveal. Проверено 126 сочетаний: 160/200/240 CSS px, DPR 2/3/4, портрет/альбом. Отчёт: [browser-qa.json](../../assets/animation-pilot/002c-b/v1/qa/browser-qa.json); четыре мобильных скриншота сохранены рядом.
- `node --test tests/animation-candidates.test.mjs` — 3/3 теста: разрешённый пакет, отказ на активном SVG-содержимом/обратном движении и неправильной геометрии/последовательности.
- Контрольные immutable SHA: `data/content/assets-v1.json` — `035d94d51e643487c8c8dab33a2ef41f3a05eb0e254678fc00324da0b1dcd7cc`; `ew-0040` poster — `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b`; `ew-0133` poster — `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e`.

Изменения `data/content/assets-v1.json`, `app/public/assets/vocabulary/ew-0040.webp`, `app/public/assets/vocabulary/ew-0133.webp` и static release gate отсутствуют. Состояние осталось `56 approved / 94 planned`; новые SVG вне `app/public` и не включены в production manifest/payload. Импорт, merge, release, deploy и публикация не выполнялись.

Исправленный кодовый commit: `3e6e28a620b992b89e46b31205d1fd5e0bb8145a`. Предварительный read-only code review выявил, что структурный валидатор `three` допускал дополнительный `<circle>`. Валидатор и browser assertions теперь требуют ровно три allowlisted группы и ноль кругов; регрессионный тест проверяет отказ на добавленный круг. Повторный read-only review подтвердил исправление и не нашёл других Critical/Important проблем. Candidate SVG, манифесты, provenance и их SHA при исправлении не менялись.

GitHub Actions на исправленном кодовом commit прошли: [push run #178](https://github.com/dvpot/EnglishWords/actions/runs/50027358185), [PR run #179](https://github.com/dvpot/EnglishWords/actions/runs/50027376109). На report HEAD `0f860953a605fd9621241764a0c843943720f234` также прошли [push #180](https://github.com/dvpot/EnglishWords/actions/runs/50027969028) и [PR #181](https://github.com/dvpot/EnglishWords/actions/runs/50027980349). Независимый Review обоих точных candidate SHA запрошен в [PR #2, comment 7802524504](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7802524504); результат ожидается. Отдельное решение владельца по каждому точному candidate path/SHA потребуется перед импортом.
