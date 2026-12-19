# B02 — дом (10 иллюстраций)

Активная партия Task 002B. Основание: [приёмка B01](../../codex/reviews/002-b01-import-acceptance.md), [план](PRODUCTION_PLAN.md), [решение владельца](PILOT_OWNER_DECISION.md). Не менять каталог и 18 утверждённых ресурсов.

## Общий промпт
```text
One original square educational flashcard illustration, one file per ID, matching approved EnglishWords Visual Style v1. Use approved ew-0033 book for simple objects and ew-0143 under for furniture style only; do not copy unrelated objects or actions. Clean semi-flat editorial illustration, restrained dark slate outlines #344054, rounded forms, subtle upper-left light, minimal soft shadows, pale neutral background #F7F8FA, approximately 10–15% safe margins, centered easily recognizable subject. Consistent simple three-quarter perspective for comparable objects; for rooms use matching open-front cutaway views. No people, text, lettering, digits, logos, watermarks, frames, photorealism or clutter. Separate square source, not a crop from a contact sheet.
```

### ew-0011 — house (дом)

Исходный brief: A small detached house. Контекст: This is our house.

```text
One small detached house in a simple three-quarter exterior view, pitched roof, front door and two windows, no other buildings, no people, no fence or large garden. Recognizable as a whole home, not a room.
```

QA: Целый отдельно стоящий дом, не интерьер.

### ew-0012 — room (комната)

Исходный brief: Cutaway of one simple furnished room. Контекст: This room is small.

```text
An open-front cutaway of one simple furnished living room with visible floor and two walls, a compact sofa and small side table. No exterior roof, kitchen appliances, bathroom fixtures or bed. Make the entire room the subject, not the furniture.
```

QA: Интерьер одной комнаты; не выдавать общий room за взаимоисключающее понятие с kitchen/bathroom.

### ew-0013 — door (дверь)

Исходный brief: A single closed wooden door. Контекст: Open the door.

```text
One closed wooden interior door in a simple matching door frame, visible handle, front or slight three-quarter view. No wall decoration, no second door, no person, no window in the door.
```

QA: Одна закрытая дверь, ручка и рама различимы.

### ew-0014 — window (окно)

Исходный brief: A simple four-pane window. Контекст: Close the window.

```text
One simple four-pane window in a frame, a clear two-by-two division, pale blue glass with restrained reflections. No wall scene, curtains, writing or view with distracting objects. The window itself is the subject.
```

QA: Четыре секции, окно узнаваемо, не похоже на дверь.

### ew-0015 — table (стол)

Исходный brief: One dining table. Контекст: The book is on the table.

```text
One plain rectangular dining table, four legs, empty top, three-quarter view. No chairs, dishes, food or other objects. Clear distinct table silhouette; use approved under table as stylistic reference only, no ball.
```

QA: Один стол без других предметов.

### ew-0016 — chair (стул)

Исходный brief: One wooden chair. Контекст: Sit on the chair.

```text
One simple wooden chair with a clear seat, backrest and four legs in a three-quarter view. No person, table, upholstery clutter or extra chair.
```

QA: Один стул, видна спинка.

### ew-0017 — bed (кровать)

Исходный brief: A single made bed. Контекст: The bed is big.

```text
One made single bed with headboard, one pillow and a neatly arranged blanket, three-quarter view. No sleeping person, bedroom furniture or surrounding room. Readable at small size.
```

QA: Одна застеленная кровать; не изображать человека.

### ew-0018 — kitchen (кухня)

Исходный brief: Simple kitchen with sink and cabinets. Контекст: I am in the kitchen.

```text
An open-front cutaway of a simple kitchen with counter, sink, cabinets and a recognizable stove. Minimal coordinated interior, no person, food, text or appliances beyond what is needed to identify a kitchen. Entire kitchen is subject.
```

QA: Кухня узнаваема по раковине и шкафам/плите, не путать с ванной.

### ew-0019 — bathroom (ванная комната)

Исходный brief: Bathroom with sink and bathtub. Контекст: The bathroom is clean.

```text
An open-front cutaway of a clean bathroom with a recognizable bathtub and sink, simple tile or wall treatment, no people, toiletries or text. Entire bathroom is subject, not an individual fixture.
```

QA: Ванна и раковина различимы; не путать с кухней.

### ew-0020 — lamp (лампа)

Исходный brief: One illuminated table lamp. Контекст: Turn on the lamp.

```text
One switched-on table lamp with a recognizable shade, upright stem and stable base, gentle contained warm glow. No table, room, wires, other lights or person. Preserve the pale neutral background outside the glow.
```

QA: Лампа светится; ореол не разрушает фон.

## Выполнение
Codex: создать 10 отдельных реальных кандидатов, использовать существующий prepare-batch-image.mjs и принятый пайплайн. Сохранять оригиналы, masters 1024×1024 и WebP 512×512 вне app/public, assets/batches/B02/v1, фактический prompt, инструмент, версию при наличии, output ID, ссылку на утверждённый референс, точные SHA и размеры, QA, manifest и страницу B02_REVIEW.md. Не имитировать генерацию. Проверить цвет углов ±3, визуально оценить весь фон и особенно белые/светлые предметы после flood fill, не повреждать контуры. WebP непрозрачный, декодируется, без лишних метаданных, ≤100 KiB; 25–70 KiB ориентир, не увеличивать искусственно. Не противопоставлять room/kitchen/bathroom как взаимоисключающие категории без контекста.

В рамках этой же партии выполнить P02 из [Review импорта B01](../../codex/reviews/002-b01-import-acceptance.md), использовать data/content/production-batches-v1.json. Не менять фактический состав плана, не создавать новую архитектуру. Тесты, npm run check, CI и отчёт. Критерии: 10/10 реальных кандидатов готовы к Review, P02 реализован и проверен, 18 approved / 132 planned неизменны. После завершения запросить ChatGPT Review. Не импортировать B02 без утверждения конкретных SHA, не начинать B03 до приёмки B02, не merge/deploy.
