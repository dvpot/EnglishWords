# B05 — части тела (10 иллюстраций)

Активная партия Task 002B по PRODUCTION_PLAN.md. Импорт B04 принят ([Review](../../codex/reviews/002-b04-import-acceptance.md)). Каталог и 46 approved ресурсов не менять. Смысл и границы частей тела определяются уже утверждёнными леммами, переводами и brief.

## Общий промпт
```text
One original square EnglishWords educational flashcard illustration per ID, matching approved Visual Style v1. Use approved ew-0087 drink and appropriate B01 adult character illustrations as artistic style references only, not as an instruction to reproduce the same person or action. Clean semi-flat editorial illustration, restrained dark slate outlines #344054, rounded shapes, subtle upper-left light and soft shadow, pale neutral background #F7F8FA, approximately 10–15% safe margins. Simple neutral adult characters in ordinary clothing; age-appropriate, non-sexual educational anatomy. Use natural varied appearances without beauty ideals, body comparison, medical procedures, injury or graphic detail. Use a consistent restrained blue pointer or outline emphasis for the intended part if necessary; do not cover the feature or add text. No lettering, digits, logos, frames, watermarks, photorealism or decorative clutter. Separate square source, not a crop from a contact sheet.
```

### ew-0041 — head (голова)

Исходный brief: Neutral fully clothed character pointing to head. Контекст: Touch your head.

```text
One fully clothed adult in a neutral simple bust view, gently touching the top or side of their head with one hand. The whole head is clearly visible and the main subject, with a subtle restrained blue pointer or outline emphasis if necessary. Do not emphasize hair alone. Ordinary neutral expression and clothing.
```

QA: Цель — голова целиком, а не только волосы; жест помогает понять значение.

### ew-0042 — eye (глаз)

Исходный brief: Neutral face with one eye gently highlighted. Контекст: Close one eye.

```text
One friendly neutral adult face in a simple front-facing bust portrait, one eye gently emphasized by a small restrained blue outline or pointer outside the eye. Both eyes anatomically normal, no makeup emphasis. The single target eye is clear; do not draw a detached eye.
```

QA: Выделен ровно один глаз, обычная нейтральная анатомия.

### ew-0043 — ear (ухо)

Исходный brief: Side view of neutral head with ear highlighted. Контекст: This is my ear.

```text
One adult head in a side view with the ear clearly visible, gently emphasized by a small restrained blue pointer or outline. Hair naturally arranged away from the ear. Visible collar, neutral expression, no jewelry or other distractors.
```

QA: Ухо видно в профиль; не закрыто волосами.

### ew-0044 — nose (нос)

Исходный brief: Neutral face with nose highlighted. Контекст: Touch your nose.

```text
One neutral adult face in a simple three-quarter bust view with the nose gently emphasized by a small restrained blue pointer or outline. Both eyes and mouth remain natural and secondary. No caricature, medical diagram or exaggerated features.
```

QA: Выделен нос; не использовать карикатурные признаки.

### ew-0045 — mouth (рот)

Исходный brief: Neutral face with mouth highlighted. Контекст: Open your mouth.

```text
One neutral adult face in a front-facing bust view with a slightly open mouth, gently emphasized by a small restrained blue pointer or outline. Simple normal expression, no close-up of the interior of the mouth, no food or action props.
```

QA: Выделен рот; без детального изображения полости рта.

### ew-0046 — hand (кисть руки)

Исходный brief: One open hand with wrist visible. Контекст: Put your hand on the table.

```text
One ordinary open hand with five fingers naturally separated and wrist visible, palm facing viewer, connected to a simple long-sleeve cuff at the wrist. Clear non-graphic silhouette, no disconnected anatomy, no jewelry, no nail polish or gesture meaning other than showing the hand.
```

QA: Пять пальцев, кисть и запястье; отличие hand от arm.

### ew-0047 — arm (рука (от плеча до кисти))

Исходный brief: Fully clothed character with entire arm highlighted. Контекст: Stretch your arm out.

```text
One fully clothed adult wearing ordinary long sleeves, extending one arm slightly outward at a comfortable angle, with the entire arm from shoulder through elbow to wrist and hand clearly visible. Use a simple restrained blue outline or pointer to emphasize the shoulder-to-wrist region, not the hand alone. Neutral pose, no exercise or physique emphasis.
```

QA: Вся рука от плеча до запястья, кисть видна; не путать с hand.

### ew-0048 — leg (нога)

Исходный brief: Fully clothed character with one leg highlighted. Контекст: Move your leg.

```text
One fully clothed adult wearing ordinary long trousers and simple shoes, standing comfortably with one leg clearly indicated by a restrained blue outline or pointer from hip to ankle. Full leg visible with knee recognizable. The other leg remains neutral, no exercise, exaggerated pose or physique emphasis.
```

QA: Нога от бедра до голеностопа в одежде; отличие leg от foot.

### ew-0049 — foot (ступня)

Исходный brief: Neutral foot in a plain sock, ankle visible. Контекст: Move your foot.

```text
One foot wearing a plain opaque sock, shown in a natural side-three-quarter view with the ankle and lower trouser cuff visible. Clearly show heel, sole and toe shape, no shoe, no bare skin emphasis, no disconnected anatomy.
```

QA: Ступня в носке, видна форма пятки и носка; не обувь и не вся нога.

### ew-0050 — hair (волосы)

Исходный brief: Neutral head with hair highlighted. Контекст: Her hair is short.

```text
One neutral adult head and shoulders, with ordinary clearly visible hair as the emphasized subject, using a subtle blue pointer or outline if needed. Natural everyday hairstyle, visible collar, no beauty standard, grooming products or comparison. Do not emphasize the whole head instead of hair.
```

QA: Цель — волосы, не форма головы; никаких оценок внешности.

## Выполнение и критерии
Использовать встроенный генератор изображений без OpenAI API/CLI согласно зафиксированному решению владельца. При недоступности указать недостающие ID, не имитировать генерацию. Использовать утверждённые персонажи как стилистические референсы; сохранять нейтральную одежду, естественные пропорции и разнообразие внешности. Указатель не должен становиться основным объектом; одинаковая визуальная система для head/eye/ear/nose/mouth/hair, hand/arm и leg/foot. Не использовать изображения как единственный критерий ответа при смысловом пересечении (head/hair, hand/arm, leg/foot). Не оценивать внешность, не изображать травмы или медицинские процедуры.
Существующий pipeline: отдельные source PNG, master PNG 1024×1024 и WebP 512×512 в assets/batches/B05/v1 вне app/public; сохранять фактические промпты, реально использованные референсы, инструмент и версию при наличии, output IDs, SHA-256, размеры, manifest, QA и страницу B05_REVIEW.md. Углы фона ±3 RGB; визуально проверять светлые области и тонкие контуры после flood fill. Непрозрачный декодируемый WebP без ICC/EXIF/XMP, ≤100 KiB; 25–70 KiB ориентир, не искусственный минимум.
Manifest: batchId=B05, batchName=body, revision=1, обязательные размеры reviewWebp, pending independentReview с reviewPackage, pending ownerReview. Существующий P03 preflight в npm run check до отправки на Review; не менять importer без конкретного дефекта.
Критерии: 10/10 реальных кандидатов, npm run check и CI, 46 approved / 104 planned неизменны; отчёт и запрос ChatGPT Review. Не импортировать B05 без утверждения конкретных SHA; B06 после приёмки B05. Без merge/release/deploy.
