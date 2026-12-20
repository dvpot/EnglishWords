# B03 — еда и напитки (9 иллюстраций)

Активная партия Task 002B по PRODUCTION_PLAN.md. Импорт B02 принят ([Review](../../codex/reviews/002-b02-import-acceptance.md)). ew-0025 apple уже входит в пилот, повторно не создавать. Каталог и 28 approved ресурсов не менять.

## Общий промпт
```text
One original square EnglishWords educational flashcard illustration, one file per ID, matching approved Visual Style v1. Use approved ew-0025 apple as the primary object style reference, only its artistic style; for glasses use ew-0087 drink as an optional reference for the glass shape, without a person. Clean semi-flat editorial illustration, restrained dark slate outlines #344054, rounded forms, subtle upper-left light and soft shadow, pale neutral background #F7F8FA, approximately 10–15% safe margins, centered recognizable subject. Use coherent scale, perspective, simple palette, and clear silhouettes. No lettering, numbers, logos, frames, watermarks, photorealism, decorative clutter or unrelated items. Separate square source image, not a crop of a contact sheet.
```

### ew-0021 — water (вода)

Исходный brief: Clear glass of water. Контекст: I drink water.

```text
One clear transparent drinking glass filled with colorless water, subtle pale blue reflection and visible waterline. No pitcher, straw, ice, lemon, person or lettering. Distinguish from the opaque white milk card.
```

QA: Прозрачная вода и видимый уровень; не молоко.

### ew-0022 — bread (хлеб)

Исходный brief: Loaf of bread with one slice. Контекст: I eat bread.

```text
One golden-brown loaf of bread with a single cut slice beside it, clear crumb texture, simple soft shading, no packaging or other food.
```

QA: Один батон и один ломтик, без посторонней еды.

### ew-0023 — milk (молоко)

Исходный brief: Glass and plain jug of white milk. Контекст: The milk is cold.

```text
One transparent glass and a plain small jug of opaque white milk, no label, cap text, person or other beverage. Keep white edges clearly outlined against pale background.
```

QA: Белая непрозрачная жидкость, стакан и кувшин; не вода.

### ew-0024 — egg (яйцо)

Исходный brief: One whole egg and one boiled half. Контекст: I want an egg.

```text
One whole egg and one boiled egg half showing white and yellow yolk, neatly arranged, no shell fragments, plate garnish or other foods.
```

QA: Одно целое яйцо и половинка варёного; не использовать как упражнение на количество.

### ew-0026 — banana (банан)

Исходный brief: One yellow banana. Контекст: I eat a banana.

```text
One yellow banana with natural curved shape, no bunch, sticker, peeled portion or other fruit.
```

QA: Один банан, не связка.

### ew-0027 — rice (рис)

Исходный brief: Bowl of cooked white rice. Контекст: We eat rice.

```text
One plain bowl of cooked white rice, distinguishable individual simplified grains, no utensils, toppings or other food. Outline bowl and rice against the pale background.
```

QA: Варёный рис, различимая структура зёрен; не суп.

### ew-0028 — meat (мясо)

Исходный brief: Simple cooked meat portion on a plate, non-graphic. Контекст: We buy meat.

```text
One recognizable cooked meat portion, such as a simple boneless steak, on a plain plate. Non-graphic prepared food, no blood, raw tissue, bones, sauces or garnish. Distinguish from fish.
```

QA: Приготовленный кусок мяса, без натурализма; не рыба.

### ew-0029 — fish (рыба)

Исходный brief: Cooked fish fillet on plate, clearly food. Контекст: I eat fish.

```text
One cooked fish fillet on a plain plate, recognizable fish-fillet shape and subtle cooked flake texture; no whole animal, blood, bones, garnish or other food. Use ordinary prepared-food presentation; visually distinct from meat.
```

QA: Приготовленное рыбное филе, узнаваемая форма, не мясо; не путать с отдельным значением живой рыбы.

### ew-0030 — soup (суп)

Исходный brief: Bowl of vegetable soup with steam. Контекст: The soup is hot.

```text
One bowl of vegetable soup, visible broth and a few simple vegetable pieces, subtle rising steam; no utensils, bread, labels or person. Distinguish from solid rice.
```

QA: Жидкий суп с овощами, локальный пар, не рис.

## Выполнение и критерии
Использовать встроенный генератор изображений без OpenAI API/CLI, согласно зафиксированному выбору владельца. Не имитировать генерацию; при отсутствии доступного инструмента зафиксировать недостающие ID. Использовать существующий prepare-batch-image.mjs и pipeline, хранить отдельные source PNG, master PNG 1024×1024 и WebP 512×512 в assets/batches/B03/v1 вне app/public. Записать фактические промпты, инструмент, версию при наличии, output IDs, реально использованные референсы, SHA-256, размеры, manifest, визуальный QA и страницу B03_REVIEW.md. Углы фона ±3 RGB; особенно проверить белые области молока, риса и яйца после flood fill, сохранить исходники. Непрозрачный декодируемый WebP без метаданных, ≤100 KiB (25–70 KiB ориентир, не искусственный минимум). Проверять различимость water/milk, rice/soup и meat/fish; не использовать неоднозначные изображения как единственный критерий ответа.

Критерии: 9/9 фактических кандидатов, проверки и CI, 28 approved / 122 planned без изменений, отчёт и запрос ChatGPT Review. Не импортировать B03 до утверждения конкретных SHA, B04 только после приёмки B03. Не создавать новый importer без конкретного дефекта. Не merge/release/deploy.
