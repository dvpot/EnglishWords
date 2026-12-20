# Независимый Review B08 — статические WebP

Дата: 18.12.2026. Проверенный candidate HEAD: `cecf50f55d68bdd03bb64ad9703391aa31bff7d2`. Проверены фактические WebP `ew-0071`–`ew-0085`; все SHA пересчитаны и совпали с [manifest](../../assets/batches/B08/v1/manifest.json). Размер/цвет: 512×512 RGB, непрозрачные; четыре угла у всех — `(246, 248, 250)`, что в допуске фона `#F7F8FA`. Все сюжеты читаются при 160 CSS px, Visual Style v1 выдержан.

## Решение

**ACCEPT 15/15** статических кандидатов по точным SHA ниже. Исходные brief и значения каталога соответствуют иллюстрациям. `go/come` показывают направление; `see/look`, `hear/listen` и `say/speak` используют нужные контекстные cues. `get/give` остаются зависимыми от точки зрения: receiving и offering показаны разными ролями/объектами, но без предложения картинки не снимают всю лексическую неоднозначность. Это ограничение зафиксировано в отчёте.

| ID | Лемма | SHA-256 WebP | Решение |
| --- | --- | --- | --- |
| ew-0071 | go | `202d42c8af615f3719899a9078f3eebd78d560423368428d6cc250381019f202` | ACCEPT |
| ew-0072 | come | `ecac989e6bbdcd676eb7835d3c36b897376dabf7541fc702288a02c2b8287c18` | ACCEPT |
| ew-0073 | get | `cc98252e8972742f71188af97675a6069e0d7ad64092256367ca07845e4f1324` | ACCEPT |
| ew-0074 | give | `248c124a9362d651ceba06ac9dbb86ef7a5d4415b213bc59aafa57f62644af3b` | ACCEPT |
| ew-0075 | take | `41ae7184fef6701883903e25ab7c6ecac2a0ffc19cc0f69b04b02c69b5396129` | ACCEPT |
| ew-0076 | make | `12e16851790fb6094e09cbf0964775661d0526d1ceb785ea7e9afd0b43df66d2` | ACCEPT |
| ew-0077 | do | `5fc5896b96f6c253320498e961b755c9a830df4b48dcc0b19802716c31e6aa7a` | ACCEPT |
| ew-0078 | see | `9fba7d12a7767d3d3e5af4501aef663707b96ff0218fa722f4ee50b34b9a5e1d` | ACCEPT |
| ew-0079 | look | `f081d9e1d678a0ca980c427f7670a547b1888a96f12f381eb10e87afbfce91ae` | ACCEPT |
| ew-0080 | hear | `1d5071c5939c50d295b6735e08c2743a3ff2c4dc2f1937f92735d9026ec27996` | ACCEPT |
| ew-0081 | listen | `0ad0a1f44ed18887610308160b55fe1698323913930adca3a9a42a501e768b86` | ACCEPT |
| ew-0082 | say | `d2111fb1661cb56c634376bb2b00c6cdade9e349f6280f223f397d1bb1d7c324` | ACCEPT |
| ew-0083 | speak | `f1c66c425389933e6aa84398ac7a432bdbb42abcbae167e9b41d660372b475c2` | ACCEPT |
| ew-0084 | read | `6ab52d7aa274c9e2fd7bc24a0302d7b56bbf312465bccdd14383b82506558f30` | ACCEPT |
| ew-0085 | write | `e6df1b3c8ff90f835c7024b43831a5cfe6a08372f9f3cb8eff100ce2b92aa59f` | ACCEPT |

## Границы решения

Этот Review принимает только статические WebP и точные SHA выше. Он не является решением владельца. Импорт не выполнялся; требуется отдельное SHA-bound решение владельца. Анимационный Review проводится отдельно и не влияет на это решение.
