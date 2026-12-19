# B06 — места и транспорт (10 иллюстраций)

Партия Task 002B; редакция v2 активна после завершения 002C-A/B. Рабочий handoff: [Task B06 v2](../../codex/tasks/002b-b06-v2.md). Импорт B05 принят ([Review](../../codex/reviews/002-b05-import-acceptance.md)). Каталог и 56 утверждённых статических WebP не менять. Анимация — согласованное дополнение по Task 002C; статический pipeline сохраняет прежние требования до отдельной приёмки новых форматов. Новое mobile-first требование применяется сразу.

## Общий промпт
```text
One original square EnglishWords educational flashcard illustration per ID, matching approved Visual Style v1. Use approved B02 house and approved B04 everyday objects as artistic style references only. Clean semi-flat editorial illustration, restrained dark slate outline #344054, rounded shapes, soft upper-left light, subtle shadow, pale neutral background #F7F8FA, approximately 10–15% safe margins. One clear focal concept, simple composition, large readable silhouettes and minimal details, designed to remain understandable at 160, 200 and 240 CSS px on small mobile screens. No text, numbers, logos, watermark, decorative frames, photorealism or unrelated objects. Separate square source image, not a collage.
```

### ew-0051 — school (школа)

Исходный brief: Recognizable school building without signage. Контекст: I go to school.

```text
One recognizable school building, low-rise symmetrical facade, prominent central entrance, simple windows and a small schoolyard path, no signs, lettering, people, flags or unrelated buildings. Make it distinguishable from a house and hospital at small size.
```

QA: Школа, а не дом или больница; главный вход и школьный контекст читаются.

### ew-0052 — shop (магазин)

Исходный brief: Small shop with display window and unlettered awning. Контекст: We go to the shop.

```text
One small storefront with a striped plain awning, large display window with a few generic simplified goods and a clear entrance. No signs, price tags, text, logos or people. Avoid a large mall scene.
```

QA: Магазин узнаваем по витрине и навесу; без текста.

### ew-0053 — hospital (больница)

Исходный brief: Hospital building with neutral medical cross symbol. Контекст: The doctor works at the hospital.

```text
One recognizable hospital building with simple entrance canopy, windows, and a neutral teal medical plus symbol, not a red cross emblem. No text, branding, ambulance, injury or people. Distinguish from school and shop.
```

QA: Больница узнаваема по нейтральному медицинскому символу; не использовать защищённую эмблему красного креста.

### ew-0054 — park (парк)

Исходный brief: Park with path, grass, tree and bench. Контекст: We walk in the park.

```text
One compact park vignette: curved pedestrian path, one or two trees, grass and one bench. No playground clutter, people, cars, text or buildings. Make park identity clear at 160–240 CSS px.
```

QA: Дорожка, скамейка и зелень различимы в малом размере.

### ew-0055 — street (улица)

Исходный brief: Simple city street with pavement and buildings. Контекст: The street is quiet.

```text
One simple city street, with a visible paved roadway and sidewalks between a few buildings, clear perspective leading into the scene. No text, signs, vehicles or people. Street rather than city skyline is the visual focus.
```

QA: Акцент на улице и тротуарах, не на панораме города.

### ew-0056 — car (машина)

Исходный brief: One ordinary car. Контекст: The car is red.

```text
One ordinary red passenger car, recognizable three-quarter side view, four wheels in correct perspective, no driver, branding, license plate text or scenery.
```

QA: Одна красная машина без лишних объектов.

### ew-0057 — bus (автобус)

Исходный brief: One city bus with no route text. Контекст: I take the bus.

```text
One city bus in clear three-quarter side view, visible passenger windows and doors, blank route display, no branding, text, driver or other vehicles. Silhouette distinct from car and train.
```

QA: Один автобус, двери и окна, без маршрутных надписей.

### ew-0058 — train (поезд)

Исходный brief: One passenger train. Контекст: We go by train.

```text
One recognizable passenger train with locomotive or leading passenger car and one attached carriage, short visible rail segment, three-quarter side view. No text, branding, station clutter or people. Keep the whole meaningful silhouette readable at small size.
```

QA: Поезд на рельсах, не автобус; читаемый силуэт.

### ew-0059 — bike (велосипед)

Исходный brief: One bicycle. Контекст: My bike is new.

```text
One ordinary bicycle in side view with two wheels, visible frame, handlebars, saddle and pedals; simple correct geometry, no rider, branding or scenery. Strong clear outlines, especially spokes and frame.
```

QA: Один велосипед, правильная геометрия двух колёс, рамы, педалей.

### ew-0060 — city (город)

Исходный brief: Simple skyline with several buildings. Контекст: This city is big.

```text
One compact skyline of several varied city buildings, simple overlapping silhouettes, no street-level scene, signs, lettering, people or vehicles. Distinguish from the street card by making the grouped buildings the focus.
```

QA: Панорама нескольких городских зданий; не отдельная улица.

## Выполнение
Использовать встроенный генератор без OpenAI API/CLI; существующий pipeline source PNG, master PNG 1024×1024 и WebP 512×512. Кандидаты вне app/public; текущая редакция v2 в assets/batches/B06/v2, v1 сохранить без перезаписи. Сохранить provenance, точные prompts, реально применённые референсы, output IDs, размеры и SHA-256, manifest и B06_REVIEW.md. Непрозрачный декодируемый WebP, фон ±3 RGB, отсутствие ICC/EXIF/XMP, ≤100 KiB; 25–70 KiB ориентир, не минимум. Manifest batchName=places-transport, pending review/owner, P03 preflight в npm run check. Проверять фактические миниатюры 160/200/240 CSS px (не менять production 512×512); в отчёте отдельно указать результаты и приложить локальную обзорную страницу или контактный лист только для QA, не использовать его как источник отдельных картинок. Учитывать различимость school/shop/hospital, street/city, car/bus/train. После 002C-A/B использовать принятую технологию: для каждого ID определить static-only или static+motion и причину, подготовить дополнительные кандидаты там, где это улучшает понимание. UI не перерабатывать повторно в B06 без отдельного дефекта.
10/10 кандидатов, npm run check, CI, отчёт и независимый Review; 56 approved / 94 planned неизменны до утверждения. B07 после приёмки импорта B06. B07–B14 по обновлённой стратегии статических и динамических ресурсов. Без merge/release/deploy.

## Активное уточнение — редакция v2 (16.12.2026)
[V1 Review](../../codex/reviews/002-b06-review.md): техническая часть и mobile QA успешны, визуальная часть требует исправления всех 10. Исправить конкретные замечания по ID, обеспечить полуобъёмную стилистику v1 (не плоские толстоконтурные пиктограммы). Если встроенный генератор недоступен, честно фиксировать ограничение; авторская SVG-техника может быть представлена только как новый кандидат при фактическом соответствии стилю, не как автоматически принятый обход. Сохранить все файлы v1. Новая revision 2, отдельные source/master/WebP, provenance и SHA; для SVG также исходный SVG и SHA. Сравнительный QA с approved house/cup, 160/200/240 CSS px и 512 px, показать исправления каждого замечания. Повторный независимый Review до запроса owner approval. Не менять production до approvals. Не начинать B06 v2 до завершения текущего 002C-A/B; B07 только после приёмки B06.

## Актуальный порядок (16.12.2026)
Владелец предложил учитывать анимацию сейчас. 002C-A активен; затем 002C-B и B06 v2. Замечания Review v1 неизменны. При планировании динамики рассмотреть car/bus/train/bike, не подменять существительное действием, не анимировать только ради движения; окончательные ID и формат определяются по пилоту. Статические и дополнительные кандидаты B06 проходят независимый Review и отдельное утверждение SHA. B06 v1 не импортировать.


## Статус 17.12.2026 — B06 v2 импортирована; ожидается post-import Review

Все 10 новых статических кандидатов `ew-0051`–`ew-0060` прошли независимый Review на точном head `46d215e877677c87e78e18f848bbc242b6b69e02` и получили SHA-bound approval владельца. Точные SHA и размеры записаны в [решении владельца](B06_OWNER_DECISION.md); все 10 WebP импортированы в production-каталог и manifest. Текущее состояние — 66 approved / 84 planned. Дождаться CI на импортном HEAD и завершить post-import Review. B07 не активировать до этой приёмки. B06 v1 остаётся исторической редакцией для сравнения и не импортируется.