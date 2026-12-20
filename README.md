# EnglishWords

Мини-приложение Telegram для изучения английских слов с русским переводом. Статическая часть содержит 150 учебных единиц, проверенную en-US IPA и утверждённые WebP. Telegram Serverless выбран целевой платформой для Mini App, бота и будущего серверного прогресса.

## Текущее состояние

Статическое производство Task 002 завершено: 150/150 записей и иллюстраций приняты. Итоговый post-import Review B14 — ACCEPT 9/9 на точном HEAD 075b1e635ea6616801106b319cd6d914631989af, PR #2 comment [7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). PR #2 готовится к итоговой приёмке и Merge; Merge, Release, Deploy и публикация в Telegram не выполнялись.

Task 003 — спецификация SQLite-прогресса и Serverless API — подготовлена, но пока не активна. Импортированные SVG-анимации пока не проигрываются приложением. B11 Animated WebP fast/slow остаются кандидатами вне production до отдельной поддержки формата и runtime.

## Разработка

Окружение закреплено: Node.js 26.15.0, npm 11.21.3, Vite 8.4.3, Ajv 8.20.0, <code>@tgcloud/cli</code> 0.3.0 и Playwright 1.66.0.

Установить зависимости командой <code>npm ci</code>, Chromium при необходимости — <code>npx playwright install chromium</code>. <code>npm run check</code> запускает полный локальный набор проверок. <code>npm run dev</code> запускает черновое приложение. <code>npm run build</code> создаёт только <code>dist-draft/</code>. <code>npm run build:release</code> локально формирует и проверяет <code>dist/</code>; это не публикация и не Deploy. Не выполнять <code>tgcloud push</code>, <code>migrate</code> или <code>run</code> без отдельного разрешения владельца.

<code>data/content/starter-v1.json</code> — единственный авторский каталог; <code>data/content/assets-v1.json</code> — манифест статики. <code>data/catalog.json</code> является историческим fixture. В рабочей сборке draft неподготовленные ресурсы заменяются явными заглушками. Сборка <code>dist/</code> не добавляется в Git.

## Документы

- [Правила AI-агентов](AGENTS.md)
- [Порядок работы](docs/WORKFLOW.md)
- [План развития](docs/ROADMAP.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [Telegram Serverless](docs/TELEGRAM_SERVERLESS.md)
- [Перенос данных](docs/DATA_MIGRATION.md)
- [Задание и критерии Task 002](codex/tasks/002-content-production.md)
- [Итоговое закрытие Task 002](codex/reports/002-final-closure.md)
- [Спецификация Task 003 — Telegram Bot, Serverless API и SQLite](codex/tasks/003-telegram-progress.md)
- [Итоговый отчёт производства 150 иллюстраций](codex/reports/002-content-production-final.md)
- [Результат B14 post-import Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)
- [Стратегия контента](docs/content/CONTENT_STRATEGY.md)
- [Атрибуция произношения](data/content/PRONUNCIATION_ATTRIBUTION.md)

Авторская документация и общение с владельцем ведутся на русском языке. Оригинальные технические справочники и лицензии сохраняются на исходном языке.
