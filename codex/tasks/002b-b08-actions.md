# Task 002B-B08 — действия

**Статус: выполнено; post-import Review ACCEPT 15/15 на `38db49c5b67fc0ec75bb21d7b5839def347d43b7`.** Решение владельца и импорт отражены ниже; следующее активное задание — [B09 actions](002b-b09-actions.md). Ветка `task/002-content-production`, PR #2 остаётся open/draft.

## Цель

Подготовить 15 статических иллюстраций партии B08 `actions` по Visual Style v1. ID, значения, переводы, IPA и исходные brief брать из `data/content/starter-v1.json`; состав сверить с `docs/content/PRODUCTION_PLAN.md` и `data/content/production-batches-v1.json`. Каталоговые поля не менять.

| ID | Lemma | Перевод | Исходный visual brief | Приоритет анимации из карты |
| --- | --- | --- | --- | --- |
| ew-0071 | go | идти, направляться | Person walking away from a house toward a school, directional cue | high |
| ew-0072 | come | приходить | Person approaching a waiting person, directional cue | high |
| ew-0073 | get | получать | Recipient taking a letter from a delivery person | conditional |
| ew-0074 | give | давать | Giver extending a book toward another person | pilot |
| ew-0075 | take | брать | Hand picking up a cup from a table | high |
| ew-0076 | make | готовить (еду) | Person assembling a sandwich | conditional |
| ew-0077 | do | делать | Person completing homework at a desk, paper without legible text | conditional |
| ew-0078 | see | видеть | Person noticing a bird within line of sight | conditional |
| ew-0079 | look | смотреть | Person intentionally looking toward a tree | high |
| ew-0080 | hear | слышать | Person noticing a bird sound, simple sound arcs | conditional |
| ew-0081 | listen | слушать | Person attentively listening to headphones | high |
| ew-0082 | say | говорить, произносить | Person briefly greeting another person with a raised hand and a small empty speech bubble | conditional |
| ew-0083 | speak | говорить, разговаривать | Two people in conversation, facing one another with natural speaking and listening gestures; no text or speech bubbles | conditional |
| ew-0084 | read | читать | Person reading an open book | high |
| ew-0085 | write | писать | Hand writing on blank paper with non-letter strokes | high |

## Сюжет и различимость

- Сохранить значения именно тех глаголов, которые заданы в каталоге. Сравнить пары `go/come`, `get/give`, `see/look`, `hear/listen`, `say/speak`; не заявлять, что картинка без языкового контекста снимает всю многозначность.
- Показать направление относительно персонажа/наблюдателя в `go/come`; смену владения и роли получателя в `get/give`; намеренность взгляда в `look` против замеченного объекта в `see`; внимание к звуку в `listen` против его восприятия в `hear`.
- Соблюдать brief для бумаги: никакого читаемого текста. Для `say` допускается только пустое speech bubble; для `speak` не использовать bubbles или текст. Не вводить подписи, буквы и декоративные детали.
- В каждой сцене один главный глагол, понятная поза/траектория и минимум контекста. Пары держать визуально согласованными там, где это помогает сравнению.

## Стиль, файлы и статический QA

1. Перед работой сверить текущие main/PR/HEAD, AGENTS.md, WORKFLOW, ROADMAP, Architecture/Migration/Telegram Serverless docs, Content Strategy, Image Style Guide, Content Pipeline, Reference Prompts, IPA attribution и текущие решения об анимации.
2. Сверить реальные approved refs `ew-0011 house` и `ew-0036 cup`. Не менять и не перекрашивать исходники или постеры утверждённых изображений.
3. Создать 15 оригинальных PNG через встроенный image generation tool; сохранить точный prompt, output ID и использованные style references. Не подменять генерацию программной SVG-графикой.
4. Сохранить source PNG, master 1024×1024, WebP 512×512, provenance и JSON manifest в `assets/batches/B08/v1/`; все кандидаты вне `app/public`.
5. Проверить sRGB, непрозрачность, фон `#F7F8FA` в пределах ±3 RGB, удаление ICC/EXIF/XMP, декодирование, WebP ≤100 KiB и точные SHA-256 для source/master/WebP. Целевой бюджет 25–70 KiB — ориентир, не наполнять файлы искусственно.
6. Посмотреть каждый фактический WebP при 160/200/240/512 CSS px; проверить DPR 2/3/4, ясность при мобильном размере, фон, силуэт и пары глаголов. В отчёте дать прямую Markdown-ссылку и inline preview каждого WebP. Не заменять картинки скриншотами или contact sheet.
7. Не менять `data/content/assets-v1.json`, release gate, production runtime или текущие 75 approved статических строк. Статический импорт — после независимого Review и SHA-bound решения согласно действующему процессу.

## Анимационный скрининг

Для всех 15 ID зафиксировать отдельный вывод static-only или candidate и короткую причину. Приоритеты high/pilot из `docs/content/ANIMATION_CANDIDATES.md` — повод проверить пользу движения, не автоматическое разрешение создать сцену. Особое внимание действиям и направлениям, но движение не должно превращать одно существительное/смысл в другой глагол.

Если отдельная сцена полезна, подготовить её как изолированный локальный candidate по `docs/content/ANIMATION_OWNER_DECISION.md`: начальный static poster; запуск через 400 мс после декодирования только на видимой активной карточке; один движущийся слой/смысл; около 1.5 с движения; пауза с poster около 2 с и цикл только когда повтор не искажает смысл. Однонаправленное действие заканчивать удерживаемым кадром без обратного цикла. Учитывать Stop/Replay, reduced motion, скрытие страницы, деактивацию и fallback. Не менять WebP poster; не реализовывать Telegram runtime в этой задаче. GIF/видео допускаются как наглядные review-производные, не production format.
В манифесте фиксировать poster/SHA, scene/SHA, provenance и таймлайн. Сцены и previews остаются вне `app/public`, пока не завершены отдельный Review и применимые approvals. Статические и анимационные решения не смешивать.

## Review и завершение

- Добавить отчёт B08 с результатами по каждому ID, прямыми WebP previews, решениями по движению, размерами, SHA, точными командами и результатами.
- Выполнить штатный local check и GitHub CI на финальном candidate HEAD; честно отметить ограничения среды.
- После завершения передать точный head и кандидаты на независимый ChatGPT Review. Не импортировать до разрешённого SHA-bound static approval.
- Не делать merge, release, deploy или публикацию в Telegram.

Следующий этап — определяется post-import Review B08 и Roadmap.
## Результат исполнения (18.12.2026)

Владелец подтвердил все 15 статических WebP по точным SHA из [B08_OWNER_DECISION.md](../../docs/content/B08_OWNER_DECISION.md). Импорт выполнен коммитом `d4163325dd145cfeffd173f8894763ed1ad511c6`; production manifest — 90 approved / 60 planned. Post-import Review — [ACCEPT 15/15](../reviews/002b-b08-import-review.md) по точным production bytes и unchanged 75 прежним approved rows.

На проверенной ревизии `38db49c5b67fc0ec75bb21d7b5839def347d43b7` успешны [Push CI #50231096134](https://github.com/dvpot/EnglishWords/actions/runs/50231096134) и [PR CI #50231105327](https://github.com/dvpot/EnglishWords/actions/runs/50231105327), включая 105/105 тестов, сборку payload, core Browser QA, v1 и v2 animation Browser QA. В QA исправлены устаревшие ожидания для `ew-0074 give`: v1 использует принятый static poster; v2 не считает superseded dev prototype активной анимацией.

Следующее активное задание — [B09 actions](002b-b09-actions.md). Шесть B08 SVG/GIF остаются review previews; в production их нет. PR #2 остаётся draft; merge, release, deploy и публикация в Telegram не выполнены.