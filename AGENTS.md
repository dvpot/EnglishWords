# EnglishWords — правила для AI-агентов

## Язык (обязательное требование владельца)
- Codex и ChatGPT общаются с владельцем **на русском языке**: ответы, вопросы, объяснения, промежуточные результаты и итоговые отчёты.
- Вся авторская документация проекта в GitHub (README, docs, задания, отчёты, review, ADR), описания Issue и PR, сообщения новых коммитов — на русском языке.
- Имена файлов, идентификаторы, API, код, команды, журналы и машинные форматы сохраняют оригинальный технический язык. Английские учебные слова, примеры и промпты генерации изображений остаются на английском, русские переводы — на русском. Сторонний оригинальный SDK reference и лицензии не переводить вместо оригинала.
- Перевод старой документации не должен менять смысл, исторические результаты, ссылки, SHA, критерии или правила безопасности. Не выдавать перевод за новое выполнение работы.

## Работа
Перед изменениями читать README.md, docs/WORKFLOW.md, docs/ROADMAP.md, docs/ARCHITECTURE.md, docs/DATA_MIGRATION.md, docs/TELEGRAM_SERVERLESS.md и активное задание. Для контента читать docs/content/CONTENT_STRATEGY.md, IMAGE_STYLE_GUIDE.md, CONTENT_PIPELINE.md, REFERENCE_PROMPTS.md и data/content/PRONUNCIATION_ATTRIBUTION.md.
Источник истины — dvpot/EnglishWords, main. Работать в отдельной ветке через PR, синхронизировать GitHub, не перезаписывать чужие изменения, не делать force-push. Не включать приватный код других проектов. Не заявлять о невыполненных проверках. Не хранить секреты и личные данные в репозитории. Тесты вне tgcloud/. Не публиковать в Telegram без отдельного разрешения владельца и проверенного App ID, payload и preflight.
Task 001 принят и объединён в main. Task 002A, pilot, B01–B11 и Task 002C-A/B приняты. B11: четыре точных static SHA утверждены владельцем, импортированы и приняты post-import Review ACCEPT 4/4 на HEAD `aaeafdb87b2d7c346dd973810b3e33c2a3170287`; Push/PR CI #50358017112/#50358032643 успешны, 105/105 тестов. Production manifest — 123 approved / 27 planned; прежние 119 approved rows сохранены. Активное задание — [B12 colors](codex/tasks/002b-b12-colors.md), девять static-only ID. Утверждённый `ew-0121 red` — неизменяемый образец. B11 Animated WebP `fast/slow` остаются вне production до отдельной поддержки схемы/runtime. PR #2 open/draft; merge/release/deploy и публикация в Telegram не выполнялись. См. ROADMAP, WORKFLOW и активное задание.
