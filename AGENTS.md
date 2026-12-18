# EnglishWords — правила для AI-агентов

## Язык (обязательное требование владельца)
- Codex и ChatGPT общаются с владельцем **на русском языке**: ответы, вопросы, объяснения, промежуточные результаты и итоговые отчёты.
- Вся авторская документация проекта в GitHub (README, docs, задания, отчёты, review, ADR), описания Issue и PR, сообщения новых коммитов — на русском языке.
- Имена файлов, идентификаторы, API, код, команды, журналы и машинные форматы сохраняют оригинальный технический язык. Английские учебные слова, примеры и промпты генерации изображений остаются на английском, русские переводы — на русском. Сторонний оригинальный SDK reference и лицензии не переводить вместо оригинала.
- Перевод старой документации не должен менять смысл, исторические результаты, ссылки, SHA, критерии или правила безопасности. Не выдавать перевод за новое выполнение работы.

## Работа
Перед изменениями читать README.md, docs/WORKFLOW.md, docs/ROADMAP.md, docs/ARCHITECTURE.md, docs/DATA_MIGRATION.md, docs/TELEGRAM_SERVERLESS.md и активное задание. Для контента читать docs/content/CONTENT_STRATEGY.md, IMAGE_STYLE_GUIDE.md, CONTENT_PIPELINE.md, REFERENCE_PROMPTS.md и data/content/PRONUNCIATION_ATTRIBUTION.md.
Источник истины — dvpot/EnglishWords, main. Работать в отдельной ветке через PR, синхронизировать GitHub, не перезаписывать чужие изменения, не делать force-push. Не включать приватный код других проектов. Не заявлять о невыполненных проверках. Не хранить секреты и личные данные в репозитории. Тесты вне tgcloud/. Не публиковать в Telegram без отдельного разрешения владельца и проверенного App ID, payload и preflight.
Task 001 принят и объединён в main. Task 002A, pilot, B01–B10 и Task 002C-A/B завершены. B10 v1: 15 точных SHA утверждены владельцем, импортированы и приняты post-import Review ACCEPT 15/15 на HEAD `ca0825aab1cfd6f431f420e2991f414c9d046a2e`; Push/PR CI успешны, 105/105 тестов. Production manifest — 119 approved / 31 planned; прежние 104 approved rows сохранены. Следующее активное задание — [B11 qualities](codex/tasks/002b-b11-qualities.md), четыре ID; статические images ожидают SHA-bound решения владельца, fast/slow animation candidates проходят независимый ChatGPT Review в пределах `docs/content/ANIMATION_OWNER_DECISION.md`. PR #2 open/draft; merge/release/deploy и публикация в Telegram не выполнялись. См. ROADMAP, WORKFLOW и активное задание.
