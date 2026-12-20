# B07 — природа и животные

Источник состава и описаний: активное задание [Task 002B-B07](../../codex/tasks/002b-b07-nature-animals.md), каталог `data/content/starter-v1.json` и план `docs/content/PRODUCTION_PLAN.md`.

## Статические кандидаты

| ID | Английское слово | Перевод | Исходный visual brief |
| --- | --- | --- | --- |
| ew-0061 | sun | солнце | Yellow sun in a pale sky |
| ew-0062 | moon | луна | One crescent moon on neutral pale sky |
| ew-0063 | tree | дерево | One leafy tree |
| ew-0064 | flower | цветок | One flower with stem and leaves |
| ew-0065 | rain | дождь | Cloud with falling raindrops |
| ew-0066 | snow | снег | Falling snowflakes over a small snowy patch |
| ew-0068 | cat | кошка | One cat sitting |
| ew-0069 | bird | птица | One small bird perched on a twig |
| ew-0070 | horse | лошадь | One horse standing |

`ew-0067 dog` уже утверждён и в партию B07 не входит. Его данные и WebP не меняются.

## Стиль и provenance

Все девять изображений подготовлены через встроенный `image_gen.imagegen` по Visual Style v1 с approved style references `ew-0011 house` и `ew-0036 cup`. Референсы использовались только для визуального стиля; их сюжеты не копировались. Исходные английские prompts, финальные output IDs, source/master/WebP размеры и SHA-256 сохранены в [manifest B07 v1](../../assets/batches/B07/v1/manifest.json).

Для sun и moon сохранён финальный результат отдельной ImageGen edit-операции с точным prompt в manifest; прежние варианты оставлены в `superseded/`. Источники не изменяются pipeline: обработка создаёт отдельные PNG master 1024×1024 и WebP review-кандидаты 512×512.

## Ограничения статуса

Независимый Review принял все девять WebP. Владелец делегировал ChatGPT самостоятельное согласование следующей статической партии; это решение применено только к B07 v1 и записано в [B07_OWNER_DECISION.md](B07_OWNER_DECISION.md). Все девять точных WebP импортированы в `app/public/assets/vocabulary/`; production manifest — 75 approved / 75 planned. Это не меняет каталог, переводы, примеры или произношение. SVG/GIF остаются review-кандидатами вне production; animation runtime не реализован.
