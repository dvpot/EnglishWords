# B01 — люди (10 иллюстраций)

Активная партия Task 002B, согласно PRODUCTION_PLAN.md. Основание — [приёмка импорта](../../codex/reviews/002-pilot-import-acceptance.md) и [решение владельца](PILOT_OWNER_DECISION.md). Словарь/IPA не менять. Это спецификация производства кандидатов, не новый самостоятельный Task.

## Общий промпт (добавлять к каждому индивидуальному)
```text
One original square educational flashcard illustration, one file per ID, in the approved EnglishWords Visual Style v1. Use the approved ew-0087 drink master as human-character style reference (not the drinking action). Clean semi-flat editorial illustration, consistent restrained dark slate outlines #344054, rounded forms, subtle upper-left light, minimal shadows, pale neutral background #F7F8FA, safe margins about 10–15%, clear central subject. All people fully clothed, neutral age-appropriate depiction, varied appearances without stereotypes or exaggerated body ideals. No text, letters, digits, logos, frames, watermarks, photorealism or clutter. Use a distinct composition for each meaning. Generate a separate square source, not crops of a contact sheet.
```

### ew-0001 — mother (мама)

Исходный brief: An adult mother smiling at her child. Контекст: My mother is at home.

```text
An adult mother smiling warmly at her school-age child in a minimal home scene, at the child's eye level. Mother is the clear central subject; child is secondary. Both fully clothed. Natural affectionate family interaction without exaggeration.
```

QA: Не превращать в портрет ребёнка; семейное отношение требует контекста.

### ew-0002 — father (папа)

Исходный brief: A father greeting his child. Контекст: My father is here.

```text
An adult father greeting his school-age child with a friendly wave in a minimal home scene. Father is the clear central subject, child secondary. Match the mother illustration's scale and level of detail, without stereotypical clothing or props.
```

QA: Не превращать в портрет ребёнка; не использовать внешность как единственное доказательство родства.

### ew-0003 — child (ребёнок)

Исходный brief: One school-age child with a toy. Контекст: The child is playing.

```text
One school-age child playing with a single simple toy on the floor. Age-appropriate neutral everyday clothes, clear view of the child, no adults or other people. Toy subordinate to the child.
```

QA: Один ребёнок, игрушка вторична.

### ew-0004 — friend (друг, подруга)

Исходный brief: Two friends waving to each other. Контекст: She is my friend.

```text
Two school-age or young adult friends of similar age, greeting each other with a relaxed wave. Both fully clothed, equal visual importance, friendly non-romantic interaction. No family, school or medical props.
```

QA: Два друга; по картинке нельзя достоверно отличить дружбу от родства — использовать контекст.

### ew-0005 — family (семья)

Исходный brief: A family group of adults and children together. Контекст: This is my family.

```text
A family group of two adults and two children standing together comfortably. Clear group composition, different ages apparent, fully clothed, natural expressions. No labels, unrelated people or elaborate surroundings.
```

QA: Одна семейная группа; не представлять этот состав как единственно возможную семью.

### ew-0006 — man (мужчина)

Исходный brief: One adult man standing neutrally. Контекст: The man is reading.

```text
One adult man standing alone neutrally, relaxed posture, ordinary casual clothes, no props, job uniform, or exaggerated gender cues. Full figure centered.
```

QA: Один взрослый; не использовать карикатурные признаки пола.

### ew-0007 — woman (женщина)

Исходный brief: One adult woman standing neutrally. Контекст: The woman is walking.

```text
One adult woman standing alone neutrally, relaxed posture, ordinary casual clothes, no props, job uniform, or exaggerated gender cues. Full figure centered. Match man illustration's scale and composition.
```

QA: Один взрослый; не использовать карикатурные признаки пола.

### ew-0008 — teacher (учитель)

Исходный brief: Teacher beside a classroom board with no writing. Контекст: The teacher is at school.

```text
One teacher standing beside a simple classroom board, holding a neutral teaching gesture toward the completely blank board. Modest ordinary clothes; a small desk is optional only if needed to identify the classroom. No writing, numbers or letters.
```

QA: Доска без надписей, роль читается по обстановке.

### ew-0009 — doctor (врач)

Исходный brief: Doctor wearing a stethoscope in a simple clinic. Контекст: The doctor is here.

```text
One doctor in a simple clean clinic, wearing a stethoscope and a plain medical coat over ordinary clothes. Clear recognizable medical context without procedures, needles, injury or patients. No medical logos or writing.
```

QA: Стетоскоп и медицинский контекст, без процедур.

### ew-0010 — person (человек)

Исходный brief: One neutral adult figure standing alone. Контекст: One person is waiting.

```text
One neutral adult figure standing alone, relaxed posture, ordinary clothes, no props or role cues. Full figure centered. Illustrate the general category person, not an inferred gender identity or body ideal.
```

QA: Не использовать person/man/woman как взаимоисключающие варианты ответа без текстового контекста.

## Обработка и приёмка
Codex: использовать доступный фактический генератор с утверждённым референсом. Если он недоступен, записать конкретный блокер, не создавать поддельные изображения или provenance. Хранить отдельные исходники, master PNG 1024×1024 и кандидаты WebP 512×512 вне app/public, например assets/batches/B01/v1/{source,master,review-webp}/. Не перезаписывать пилот. Сохранять реальные размер исходника, инструмент/версию при наличии, output ID, референс, полный фактически поданный промпт или честное ограничение, SHA-256 исходника/мастера/WebP, размер и технический QA. Повторно использовать существующий process-image.mjs и принятые правила P01; не расширять жёсткий allowlist пилотного importer и не использовать его для чужих ID. При необходимости ограниченно обобщить подготовку кандидатов с тестами, не ломая pilot workflow. Новый importer для B01 не обязателен до решения по конкретным файлам.
Контролировать соответствие каталогу, фон (#F7F8FA, целевой допуск ±3; исключение для восьми пилотов не переносить автоматически), визуальную ясность, композицию, декодирование, непрозрачность, размер ≤100 KiB, отсутствие текста, отсутствие дублей. Не повышать вес до 25 KiB искусственно. Создать manifest кандидатов и контактный лист/страницу с ссылками на все 10 фактических WebP и SHA для Review. Не ставить production approved без решения по фактическому файлу.
Критерий текущего шага: 10/10 отдельных кандидатов с исходниками и техническими результатами, готовые к независимому Review; 8/150 production approved неизменны, остальные 142 planned; npm run check, CI, обновлённый отчёт и PR #2. Если получено меньше 10 — честно указать недостающие ID. Не начинать B02 до приёмки B01, не merge/deploy.

## Результат подготовки — 15.12.2026

Подготовлены 10/10 кандидатов. Фактические prompts, output IDs, SHA-256 исходников/мастеров/WebP и результаты QA сохранены в [manifest B01](../../assets/batches/B01/v1/manifest.json); изображения и ссылки для независимой проверки — в [материалах Review](B01_REVIEW.md). Все production WebP остаются кандидатами вне `app/public`; production manifest сохранён в состоянии 8 `approved` / 142 `planned`. Текущий шаг — независимый ChatGPT Review, затем отдельное решение владельца по каждому фактическому файлу. B02 не начинать до приёмки Review B01.
