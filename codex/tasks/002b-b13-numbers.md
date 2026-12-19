# Task 002B-B13 — числительные

Статус: B13 Numbers активна после закрытия B12. Независимый визуальный Review — ACCEPT 9/9 на HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`, запись: [PR #2 comment 7853576918](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7853576918). Codex выполняет воспроизводимую сверку фактических SHA-256; окончательный технический Review и отдельное SHA-bound решение владельца остаются обязательными до импорта. Подготовлены девять статических candidate WebP: `ew-0131`, `ew-0132`, `ew-0134`–`ew-0140`. Основание активации: B12 post-import Review ACCEPT 9/9, зафиксирован владельцем в PR #2 comment [7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881).

## До начала

- Прочитать общий [brief B13](../../docs/content/B13_NUMBERS.md), [style guide](../../docs/content/IMAGE_STYLE_GUIDE.md), [pipeline](../../docs/content/CONTENT_PIPELINE.md), [reference prompts](../../docs/content/REFERENCE_PROMPTS.md), [animation decision](../../docs/content/ANIMATION_OWNER_DECISION.md), общий workflow и active task.
- Проверить производство чисел: точное число одинаковых яблок, без числовых надписей, дополнительные предметы отсутствуют.
- Не изменять утверждённый `ew-0133 three`, его статический WebP, SHA и SVG-анимацию.

## Выполнение

1. Создать по одной отдельной композиции на каждый ID из утверждённого центрального мотива `ew-0133`. Честно записать программный способ создания; промпты ImageGen не выдумывать.
2. Сохранить source PNG, master PNG 1024×1024 и review WebP 512×512 под `assets/batches/B13/v1/`, вне `app/public`. Вести provenance, параметры композиции, размеры, фактические SHA-256 и `SHA256SUMS`.
3. Проверить точное количество раздельных объектов и отсутствие обрезки/касания. Выполнить Browser QA при 160 CSS px с DPR 2/3/4; сохранить скриншоты и ограничения.
4. Документировать оценку анимации остальных числительных отдельно. Новые анимации B13 не создавать.
5. Собрать inline gallery, QA, отчёт и полный CI по текущему candidate HEAD. Review package должен перечислять все девять точных SHA, связывать их с текущим HEAD и production baseline 132/18.
6. Запросить независимый ChatGPT Review в PR #2. Кандидаты не импортировать до отдельного решения владельца по точным SHA.

## Gate и ограничения

- Все девять файлов должны совпадать с manifest и SHA256SUMS, иметь точное число яблок и сохранять стиль approved reference.
- Production manifest остаётся 132 approved / 18 planned. Новый candidate находится вне `app/public`.
- Сохранить static и animation SHA `ew-0133`; не редактировать запись/файл его пилота.
- PR #2 оставить draft. Не выполнять merge, release, deploy или Telegram publication.
