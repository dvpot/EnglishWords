# Кандидаты SVG-анимаций 002C-B, v1

В каталоге находятся два dev-only дополнения к утверждённым постерам `ew-0040 clock` и `ew-0133 three`. SVG — прозрачные локальные слои. Они не содержат копии постера и не меняют его байты. После SHA-bound решения владельца копии добавлены в `app/public/assets/animations/`; исходные кандидаты оставлены как provenance. Каждый кандидат связан отдельным манифестом и provenance с approved poster SHA, сценой v2, её исходником и точным SHA-256.

Источники-кандидаты остаются в этом каталоге, а утверждённые копии в `app/public` побайтно сверяются отдельным validator. Production manifest `data/content/animations-v1.json` независим от статического manifest. Mini App пока не подключает runtime этих ресурсов.

`npm run pilot:animation:002c-b:qa` запускает браузерный QA в Chromium и сохраняет отчёт и скриншоты в `qa/`. `npm run validate:animation-candidates` проверяет отдельный fail-closed candidate manifest, provenance, SHA, approved poster bindings и безопасный SVG allowlist. Оба действия включены в `npm run check`.

Текущий статус: оба candidate SHA получили ACCEPT Review и решение владельца от 17.12.2026; точные пути/SHA записаны в [ANIMATION_OWNER_DECISION.md](../../../../docs/content/ANIMATION_OWNER_DECISION.md). Движение проверяется в анимационных GIF-предпросмотрах; точные SVG-файлы остаются доступны для повторной проверки по SHA.


## Движение — GIF-предпросмотр

Ниже показаны сами анимации, не статичные кадры. GIF-файлы служат только для визуального просмотра в GitHub; согласование привязано к исходным SVG SHA из manifests и Review.

### ew-0040 clock

![Анимация ew-0040 clock](preview/gifs/clock.gif)

### ew-0133 three

![Анимация ew-0133 three](preview/gifs/three.gif)

SHA-256 предпросмотров: clock `5d790c08e0b4a77461c4d4eac4791c94a5df9c87e74d9c312fddb2c2d97890b6`; three `9bce1ad876061f9dedecf7b36ea3e8a9ded1d90811169a6750fd8d69c64a6aea`.
