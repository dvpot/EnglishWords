# Эталонные промпты — пилот из восьми единиц

Общий художественный стиль Visual Style v1 утверждён владельцем 15.12.2026. Для пилота созданы восемь оригинальных кандидатов; ID сверены с `data/content/starter-v1.json`. Исходные PNG сохранены отдельно, мастера 1024 × 1024 и WebP-превью 512 × 512 подготовлены установленным pipeline. Каждый результат проходит индивидуальную проверку; ни один не переводить в `approved` и не включать в `app/public` до решения владельца. Файлы, provenance, размеры и SHA-256 записаны в [pilot manifest](../../data/content/pilot-assets-v1.json), checklist — в [листе приёмки](PILOT_REVIEW.md).

| ID | Единица | Цель композиции |
| --- | --- | --- |
| `ew-0025` | apple | Один узнаваемый красный плод; без других фруктов. |
| `ew-0033` | book | Одна закрытая книга с пустой обложкой; без букв и надписей. |
| `ew-0067` | dog | Одна дружелюбная собака стоит в спокойной позе. |
| `ew-0087` | drink | Одно действие питья: человек подносит стакан воды ко рту. |
| `ew-0101` | big | Два шара одинакового вида; большой — главный, малый — только для сравнения. |
| `ew-0121` | red | Один красный шар по шаблону серии цветов. |
| `ew-0133` | three | Ровно три одинаковых яблока, без других предметов того же типа. |
| `ew-0143` | under | Красный шар явно расположен под синим столом. |

## Точные английские промпты

### `ew-0025` — apple

```text
Create one original square educational flashcard illustration for the noun “apple”. Show exactly one ripe red apple with one small green leaf, viewed at a clear three-quarter angle. Center the apple and make it the only object in the scene. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outline, rounded geometry, soft light from the upper left, subtle shadow, pale neutral background #F7F8FA, and 10–15% safe margins. The apple should occupy about 70% of the frame and have a natural recognizable shape. Do not include a bite, a cut apple, another fruit, text, letters, labels, logos, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Видно один целый красный плод и один лист; плод занимает примерно 65–80% кадра; фон и ракурс пригодны как образец для других предметов еды. Отвергнуть лишние яблоки, надрез/укус, нечитаемую форму или любой текст.

### `ew-0033` — book

```text
Create one original square educational flashcard illustration for the noun “book”. Show exactly one closed everyday book, viewed at a slight three-quarter angle so both its blank cover and page block are clear. Center the book as the only object. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outline, rounded geometry, soft light from the upper left, subtle shadow, pale neutral background #F7F8FA, and 10–15% safe margins. The book should occupy about 70% of the frame and use a calm, natural cover color. Its cover and spine must be completely blank. Do not show readable or pseudo-readable writing, letters, labels, logos, hands, other objects, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Объект безошибочно читается как книга, а не коробка или планшет; обложка и корешок пустые; в кадре ровно одна книга.

### `ew-0067` — dog

```text
Create one original square educational flashcard illustration for the noun “dog”. Show exactly one friendly, non-aggressive domestic dog standing in a relaxed neutral pose, with its whole body visible and all four legs distinguishable. Use a simple recognizable dog silhouette, natural coat colors, and a calm expression. Center the dog as the only subject. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outline, rounded geometry, soft light from the upper left, subtle shadow, pale neutral background #F7F8FA, and 10–15% safe margins. The dog should occupy about 70% of the frame. Do not include another animal, a person, a leash, a collar with text, a setting with clutter, text, letters, logos, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Видна ровно одна собака, полностью помещающаяся в кадр; силуэт не похож на волка или лису; поза и выражение безопасные и нейтральные. Совпадает с кратким описанием manifest: собака стоит.

### `ew-0087` — drink

```text
Create one original square educational flashcard illustration for the verb “drink”. Show one fully clothed adult clearly drinking water: the person is holding a transparent drinking glass and bringing its rim to their mouth. Make the action readable from the hand, glass, and mouth position; show a small visible amount of clear water in the glass. Use a neutral, friendly expression and a simple three-quarter view. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outline, rounded geometry, soft light from the upper left, subtle shadow, pale neutral background #F7F8FA, and 10–15% safe margins. Keep the person and glass centered, occupying about 70% of the frame. Do not add food, bottles, a second person, alcohol cues, text, letters, logos, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Действие питья однозначно; видны стакан и контакт стакана со ртом; персонаж полностью одет; нет предметов, меняющих значение на «наливать» или «готовить напиток».

### `ew-0101` — big

```text
Create one original square educational flashcard illustration for the adjective “big”. Show exactly two plain spheres with the same shape, material, color, lighting, and camera angle. Make one sphere clearly large and dominant in the foreground; place one much smaller comparison sphere beside it without overlap. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outline, rounded geometry, soft light from the upper left, subtle shadows, pale neutral background #F7F8FA, and 10–15% safe margins. The large target sphere should occupy about 60% of the frame. Do not use text, labels, arrows, measurements, extra objects, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** В кадре ровно два шара одинакового вида; разница размеров очевидна; большой шар служит целью, маленький — только сравнением. Не допускать, чтобы различие формы/цвета объясняло выбор вместо размера.

### `ew-0121` — red

```text
Create one original square educational flashcard illustration for the color adjective “red”. Show exactly one perfectly round plain sphere in the approved red target hue #E53935. Match the shared color-series composition: centered sphere, same apparent size, camera angle, outline, lighting, and background as every other color item. Use the v1.0 illustration style: semi-flat editorial vector-like form, restrained dark-slate outline, soft upper-left light, a subtle shadow, pale neutral background #F7F8FA, and 10–15% safe margins. The sphere should occupy about 70% of the frame. Do not show any other colored object, gradient or color cast that changes the target hue, text, labels, letters, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Ровно одна сфера; целевой красный цвет проверен после конвертации в sRGB; обводка сохраняет видимость на фоне. Все остальные пилотные цвета должны иметь ту же композицию и размер объекта.

### `ew-0133` — three

```text
Create one original square educational flashcard illustration for the numeral “three”. Show exactly three identical ripe red apples, each with one small green leaf, arranged in a neat row with clear gaps and no overlap. Every apple must be fully visible and have the same size, shape, angle, and color. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outlines, rounded geometry, soft light from the upper left, subtle shared shadows, pale neutral background #F7F8FA, and 10–15% safe margins. Keep the three apples centered and make their count immediately verifiable. Do not include a fourth partial apple, any other countable object, a numeral, text, labels, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Ровно три полностью видимых одинаковых яблока; ни одно не закрывает другое; нет лишних предметов или частичных объектов по краям. Число легко проверить одним взглядом.

### `ew-0143` — under

```text
Create one original square educational flashcard illustration for the preposition “under”. Show one red ball clearly below a small simple blue table. Use a slightly elevated three-quarter view: the tabletop is above the ball, the ball rests on the floor between the table legs, and the ball is not on top of, behind, or beside the table. Keep the ball and table fully visible and separate enough that their spatial relation is unmistakable. Use the v1.0 illustration style: semi-flat editorial vector-like forms, restrained dark-slate outlines, rounded geometry, soft light from the upper left, subtle shadows, pale neutral background #F7F8FA, and 10–15% safe margins. Center the pair with the red ball as the clear target. Do not add arrows, other balls, boxes, text, labels, letters, a frame, or a watermark. Output one 1024 x 1024 sRGB PNG, not a collage.
```

**Критерии.** Шар ниже столешницы и внутри области между ножками; шар не находится позади, рядом или на столе; ракурс не разрушает пространственную связь. Сохранить систему «красный шар + синий предмет» для других положений.

## Формат contact sheet для согласования

- Сетка 4 × 2 в порядке таблицы выше, одинаковые ячейки 256 × 256 px, поля между ними 16 px.
- В каждой ячейке — только квадратный визуальный файл без встроенной подписи, рамки или водяного знака.
- Под ячейкой отдельно подписать `ID`, lemma и короткий статус QA в Markdown/HTML. Подписи — часть листа согласования, не изображения для приложения.
- В [pilot manifest](../../data/content/pilot-assets-v1.json) для каждого файла записывать путь, SHA-256, способ создания, инструмент/версию, ID результата, референс-промпт, контрольные измерения и состояние проверки.
- Исходные PNG, мастера и WebP-превью держать вне deployable public tree до явного решения владельца. Production manifest оставляет все восемь строк `planned` и без SHA/provenance; release gate остаётся закрытым.
