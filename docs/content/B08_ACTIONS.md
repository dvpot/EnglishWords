# B08 — действия

Источник состава и значений: активное задание [Task 002B-B08](../../codex/tasks/002b-b08-actions.md), каталог `data/content/starter-v1.json`, план `docs/content/PRODUCTION_PLAN.md` и `data/content/production-batches-v1.json`. Таблица сохраняет catalog lemmas, переводы и исходные visual brief без правки данных каталога. Полные фактические prompts, output IDs, source/master/WebP SHA и итерации сохранены в [manifest B08 v1](../../assets/batches/B08/v1/manifest.json) и [provenance-prompts](../../assets/batches/B08/v1/provenance-prompts.json).

| ID | English lemma | Перевод | Исходный visual brief | Приоритет движения |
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

## Стиль и происхождение

Кандидаты созданы встроенным `image_gen.imagegen` по утверждённому Visual Style v1 с approved style references `ew-0011 house` и `ew-0036 cup`. Референсы использованы только для стиля; их изображения не менялись. Исходники, мастера, WebP, provenance и QA сохранены вне `app/public` в `assets/batches/B08/v1/`.
