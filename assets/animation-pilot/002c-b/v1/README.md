# Кандидаты SVG-анимаций 002C-B, v1

В каталоге находятся два dev-only дополнения к утверждённым постерам `ew-0040 clock` и `ew-0133 three`. SVG — прозрачные локальные слои. Они не содержат копии постера и не меняют его байты. Каждый кандидат связан отдельным манифестом и provenance с approved poster SHA, сценой v2, её исходником и точным SHA-256.

Кандидаты не входят в `app/public`, статический production manifest или production runtime. Независимый Review и отдельное решение владельца, привязанное к точному пути и SHA-256 каждого SVG, обязательны до импорта.

`npm run pilot:animation:002c-b:qa` запускает браузерный QA в Chromium и сохраняет отчёт и скриншоты в `qa/`. `npm run validate:animation-candidates` проверяет отдельный fail-closed candidate manifest, provenance, SHA, approved poster bindings и безопасный SVG allowlist. Оба действия включены в `npm run check`.

Текущий статус: независимый Review обоих candidate SHA принят. Импорт по-прежнему запрещён до отдельного решения владельца по точному пути и SHA каждого файла; вывод Review и ограничения записаны в [codex/reviews/002c-b-svg-review.md](../../../../codex/reviews/002c-b-svg-review.md).
