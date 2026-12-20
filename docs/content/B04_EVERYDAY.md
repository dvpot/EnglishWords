# B04 — повседневные предметы (9 иллюстраций)

Активная партия Task 002B по PRODUCTION_PLAN.md. Импорт B03 и P03 приняты ([Review](../../codex/reviews/002-b03-import-acceptance.md)). ew-0033 book уже входит в пилот, повторно не создавать. Каталог и 37 approved ресурсов не менять.

## Общий промпт
```text
One original square EnglishWords educational flashcard illustration, one file per ID, matching approved Visual Style v1. Use approved ew-0033 book and suitable approved B02 objects as artistic style references only; do not include their unrelated objects. Clean semi-flat editorial illustration, restrained dark slate outlines #344054, rounded forms, subtle upper-left light and soft shadow, pale neutral background #F7F8FA, approximately 10–15% safe margins, centered recognizable subject. Coherent proportions and simple palette; clear at small size. No lettering, numbers, logos, watermarks, card frames, photorealism or decorative clutter. Separate square source, not crop of contact sheet.
```

### ew-0031 — phone (телефон)

Исходный brief: One smartphone with blank screen. Контекст: This is my phone.

```text
One modern smartphone viewed slightly from above and front, blank dark blue screen, simple rounded rectangular body, no icons, text, brand or person. Clear phone silhouette.
```

QA: Один смартфон, экран без надписей и значков.

### ew-0032 — key (ключ)

Исходный brief: One ordinary house key. Контекст: I have a key.

```text
One ordinary metal house key with a round head, a small circular hole and a toothed shaft, isolated, no keyring, lock or other keys.
```

QA: Один ключ, отверстие и зубцы читаются.

### ew-0034 — bag (сумка)

Исходный brief: One everyday shoulder bag. Контекст: My bag is on the chair.

```text
One everyday shoulder bag, simple recognizable bag body, closed flap and one shoulder strap arranged clearly, no brand, letters, person or extra items.
```

QA: Одна сумка с ремнём, без посторонних предметов.

### ew-0035 — pen (ручка)

Исходный brief: One ballpoint pen. Контекст: I write with a pen.

```text
One simple ballpoint pen, angled diagonally, with visible ballpoint tip and clip, no brand, writing, paper or extra pens. Distinguish from a pencil.
```

QA: Одна шариковая ручка, наконечник различим; не карандаш.

### ew-0036 — cup (чашка)

Исходный brief: One ceramic cup with handle. Контекст: This cup is empty.

```text
One empty ceramic cup with a clearly visible handle and open rim, simple three-quarter view, no saucer, drink, spoon, steam or pattern.
```

QA: Одна пустая чашка с ручкой; не стакан или миска.

### ew-0037 — shoe (туфля)

Исходный brief: One simple everyday shoe. Контекст: This shoe is new.

```text
One ordinary closed-toe everyday low shoe, clear side-three-quarter view, no person, second shoe, brand, high heel or exaggerated decoration.
```

QA: Одна закрытая повседневная туфля, не пара.

### ew-0038 — shirt (рубашка)

Исходный brief: One button-up shirt. Контекст: His shirt is blue.

```text
One blue button-up shirt, collar, buttons and sleeves visible, neatly arranged without a wearer, no text, logos or patterns.
```

QA: Синяя рубашка с воротником и пуговицами, не футболка.

### ew-0039 — money (деньги)

Исходный brief: Generic coins and banknotes without markings. Контекст: I need money.

```text
One small arrangement of generic banknotes and coins, stylized blank rectangular notes with simple geometric border motifs and round coins; no real currency reproduction, numbers, denomination, letters, portrait or symbols. Clearly recognizable as money.
```

QA: Деньги узнаваемы по сочетанию купюр и монет; без реальных реквизитов и цифр.

### ew-0040 — clock (часы)

Исходный brief: Analog wall clock with tick marks and hands, no numerals. Контекст: Look at the clock.

```text
One round analog wall clock, simple face with twelve tick marks and two hands, no numbers, text, brand, decorative objects or wall scene. Clearly recognizable as a clock.
```

QA: Аналоговые настенные часы, стрелки и деления, без цифр.

## Выполнение и критерии
Использовать встроенный генератор изображений без OpenAI API/CLI согласно решению владельца. При недоступности генератора указать недостающие ID; не имитировать генерацию. Существующий pipeline: отдельные source PNG, master PNG 1024×1024 и WebP 512×512 в assets/batches/B04/v1 вне app/public; сохранить фактические промпты, реальные референсы, инструмент и версию при наличии, output IDs, SHA-256, размеры, manifest, QA и страницу B04_REVIEW.md. Углы фона ±3 RGB, визуально проверять светлые поверхности и тонкие контуры после flood fill. WebP непрозрачный, декодируемый, без ICC/EXIF/XMP, ≤100 KiB; 25–70 KiB ориентир, не искусственный минимум. Проверить различимость cup/water glass, shirt/других видов одежды, pen/карандаша; не требовать распознавания неоднозначных понятий только по картинке.

Манифест: batchId=B04, batchName=everyday, revision=1, правильные обязательные размеры у каждого reviewWebp, pending independentReview с reviewPackage, pending ownerReview. Использовать текущий preflight P03 в npm run check; проверять фактическую B04 до отправки на Review. Не менять importer без конкретного дефекта.
Критерии: 9/9 реальных кандидатов, npm run check и CI, 37 approved / 113 planned неизменны; отчёт и запрос ChatGPT Review. Не импортировать B04 без утверждения конкретных SHA; B05 после приёмки B04. Без merge/release/deploy.
