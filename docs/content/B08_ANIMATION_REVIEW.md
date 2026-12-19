# B08 — пакет независимого Review анимационных кандидатов

Статический Review, точное решение владельца и post-import Review WebP завершены; см. [B08_REVIEW.md](B08_REVIEW.md) и [post-import Review](../../codex/reviews/002b-b08-import-review.md). Этот отдельный пакет содержит независимо принятые ChatGPT animation candidates и их движущиеся preview GIF. Ни SVG, ни GIF B08 не импортированы в production или подключены к runtime; они остаются review previews.

## Скрининг всех действий

| ID | Слово | Решение | Обоснование |
| --- | --- | --- | --- |
| ew-0071 | go | animation-candidate | Кандидат: перемещение человека от дома к школе усиливает направление от исходной точки; движение заканчивается без обратного цикла. |
| ew-0072 | come | animation-candidate | Кандидат: человек приближается к ожидающему персонажу, наглядно показывая направление к собеседнику. |
| ew-0073 | get | animation-candidate | Кандидат: движение конверта к руке получателя показывает получение; сама анимация не разрешает перспективу get без языкового контекста. |
| ew-0074 | give | animation-candidate | Кандидат: книга движется от дающего к другому человеку, показывая направление передачи; языковой контекст всё ещё нужен для выбора роли. |
| ew-0075 | take | animation-candidate | Исправленная сцена v3: начальная высота чашки согласована с неизменяемым WebP-постером; кисть, рукав и чашка поднимаются одним слоем без возврата к столу. |
| ew-0076 | make | static-only | Static-only: сборка сэндвича уже читается по статической позе и ингредиентам; добавочное движение мало помогает выбрать именно make. |
| ew-0077 | do | static-only | Static-only: домашнее задание на столе задаёт контекст для do; универсальный смысл глагола без фразы движение не уточнит. |
| ew-0078 | see | static-only | Static-only: птица находится в поле зрения персонажа; движение не отделит see от намеренного look. |
| ew-0079 | look | static-only | Static-only: направленный взгляд и жест руки к дереву передают намерение смотреть; анимация взгляда мало добавит. |
| ew-0080 | hear | static-only | Static-only: дуги звука от птицы к персонажу уже показывают восприятие звука; движение не требуется для cue hear. |
| ew-0081 | listen | static-only | Static-only: наушники и сосредоточенная поза показывают внимательное слушание; движение мало отличит listen от hear. |
| ew-0082 | say | static-only | Static-only: поднятая рука и маленькое пустое облачко передают короткое обращение; дополнительное движение не нужно. |
| ew-0083 | speak | static-only | Static-only: встречные позы и жесты показывают разговор двух людей; движение рта мало помогает и может отвлекать. |
| ew-0084 | read | static-only | Static-only: открытая книга и взгляд на страницу показывают чтение; переворот страницы был бы декоративным. |
| ew-0085 | write | animation-candidate | Кандидат: штрихи появляются от пишущей руки и карандаша, создавая прямой cue write; используются только не-буквенные линии. |

## Кандидаты и точные файлы

Таймлайн SVG: начало со static poster, один проход 1,5 с после 400 мс задержки от декодирования, финальный кадр удерживается; reduced motion отключает движение. GIF — только review производные: 2 с постер и 1,5 с движения, циклическое проигрывание GIF не является runtime поведением.

### ew-0071 — go

SVG SHA-256: `5beb0f40c3a3d04a221ae973e731fcc961ba0c7e69fc37e50bf7ab89fc3388ae` · poster SHA-256: `202d42c8af615f3719899a9078f3eebd78d560423368428d6cc250381019f202` · GIF SHA-256: `b1926ee141c942fcc0bb687a8fdd0e3dc581898d1c2d6c6c8e06231aa2b6413f`. 111989 байт, 12 кадров, 2 с постер + 1,5 с движения.

![ew-0071 go — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0071-go.gif)

### ew-0072 — come

SVG SHA-256: `5ac5d6dae2d99e833e3ec6b2467572c70760a27d4734ed1eb9e2bf6a4a4ea026` · poster SHA-256: `ecac989e6bbdcd676eb7835d3c36b897376dabf7541fc702288a02c2b8287c18` · GIF SHA-256: `94b4f30b434d5db9be218977107152bb0962ece1be36aa524d875941a2128e3e`. 87806 байт, 12 кадров, 2 с постер + 1,5 с движения.

![ew-0072 come — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0072-come.gif)

### ew-0073 — get

SVG SHA-256: `8281819d1f35a0a9c887575def7f9e9f665ff51c88bf52fc31195b5111d99d4c` · poster SHA-256: `cc98252e8972742f71188af97675a6069e0d7ad64092256367ca07845e4f1324` · GIF SHA-256: `88ae58815ee7f9c49362ff49d84fa2912d6ccc007ad4c1dabe34c3449958178f`. 120380 байт, 13 кадров, 2 с постер + 1,5 с движения.

![ew-0073 get — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0073-get.gif)

### ew-0074 — give

SVG SHA-256: `22cdbdfbf2bf645e59ebfa81413d2388f7c565498b8516c52f358b38da717dec` · poster SHA-256: `248c124a9362d651ceba06ac9dbb86ef7a5d4415b213bc59aafa57f62644af3b` · GIF SHA-256: `d3da4ae3bcf282aa8da34faeb094e8c53d5a84fa786bc1aa75b92d09f75e3c56`. 119853 байт, 13 кадров, 2 с постер + 1,5 с движения.

![ew-0074 give — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0074-give.gif)

### ew-0075 — take

SVG SHA-256: `2681f9ff2758bd296b7fe99396a6a979b0d2c248125f8ba2f3dcecfcc0081830` · poster SHA-256: `41ae7184fef6701883903e25ab7c6ecac2a0ffc19cc0f69b04b02c69b5396129` · GIF SHA-256: `6f8a77d168f0f0949bf627ba003210ef7344da3fb8e8569bb3c542b7d4207389`. 98724 байта, 13 кадров, 2 с постер + 1,5 с движения. Версия v3 **ACCEPT** на exact HEAD `e8f77fe3357f1a51c388d59d12e3bd8cd249744d`; заключение и history предыдущих двух CHANGE REQUEST — в [animation review log](../../codex/reviews/002b-b08-animation-review.md).

![ew-0075 take — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0075-take.gif)

### ew-0085 — write

SVG SHA-256: `0146ac63e74d5a48160ab7d6272f9311a26f1e2d5a5c4c044ad97f401e2ddc99` · poster SHA-256: `e6df1b3c8ff90f835c7024b43831a5cfe6a08372f9f3cb8eff100ce2b92aa59f` · GIF SHA-256: `c6c73cde8c1925c4df19739bef5fcfb6b5976ed68b3eccc10ba8f90512e0493b`. 88921 байт, 13 кадров, 2 с постер + 1,5 с движения.

![ew-0085 write — движущееся GIF-превью](../../assets/batches/B08/v1/preview-gifs/ew-0085-write.gif)


Browser QA, responsive samples, reduced-motion checks и кадры записаны в [animation-results.json](../../assets/batches/B08/v1/qa/animation-results.json), GIF checks — в [gif-results.json](../../assets/batches/B08/v1/qa/gif-results.json). Первичный independent review на `cecf50f55d68bdd03bb64ad9703391aa31bff7d2` принял пять сцен и static-only screening 9/9; take v1 получил CHANGE REQUEST из-за расхождения кисти и чашки. Повторный review на `59d78b4a11b600f712099262761ba8aebc3b6d92` подтвердил контакт в v2, но попросил убрать скачок между поднятым WebP-постером и первым SVG-кадром. Take v3 начинает сцену с чашкой уже над столом и получил ACCEPT на exact SHA; точные решения и хэши записаны в manifest и review log. Решения и хэши зафиксированы в [animation-candidate-manifest](../../assets/batches/B08/v1/animation-candidate-manifest.json) и [review log](../../codex/reviews/002b-b08-animation-review.md). Импорт статических WebP не зависит от анимационного решения, но всё равно требует отдельного решения владельца по каждому точному WebP SHA.
