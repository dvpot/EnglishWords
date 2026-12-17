# Кандидаты SVG-анимаций 002C-B, v1

В каталоге находятся два dev-only дополнения к утверждённым постерам `ew-0040 clock` и `ew-0133 three`. SVG — прозрачные локальные слои. Они не содержат копии постера и не меняют его байты. После SHA-bound решения владельца копии добавлены в `app/public/assets/animations/`; исходные кандидаты оставлены как provenance. Каждый кандидат связан отдельным манифестом и provenance с approved poster SHA, сценой v2, её исходником и точным SHA-256.

Источники-кандидаты остаются в этом каталоге, а утверждённые копии в `app/public` побайтно сверяются отдельным validator. Production manifest `data/content/animations-v1.json` независим от статического manifest. Mini App пока не подключает runtime этих ресурсов.

`npm run pilot:animation:002c-b:qa` запускает браузерный QA в Chromium и сохраняет отчёт и скриншоты в `qa/`. `npm run validate:animation-candidates` проверяет отдельный fail-closed candidate manifest, provenance, SHA, approved poster bindings и безопасный SVG allowlist. Оба действия включены в `npm run check`.

Текущий статус: оба candidate SHA получили ACCEPT Review и решение владельца от 17.12.2026; точные пути/SHA записаны в [ANIMATION_OWNER_DECISION.md](../../../../docs/content/ANIMATION_OWNER_DECISION.md). Движение проверяется в анимационных GIF-предпросмотрах; точные SVG-файлы остаются доступны для повторной проверки по SHA.
