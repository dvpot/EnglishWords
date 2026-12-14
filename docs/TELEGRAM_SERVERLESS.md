# Telegram Serverless deployment

Official reference: https://core.telegram.org/bots/serverless/

No EnglishWords app ID, Serverless revision, CLI authentication or live DB has been verified. Task 001 does not deploy. GitHub Pages is not the target; do not disable any existing service until new release has been accepted.

Before an explicitly authorized release: confirm BotFather app ID and bot username with owner; use a dedicated staging app where feasible; install pinned dependencies, run checks, build exact dist and inspect runtime module list. Keep .tgcloud/ and TGCLOUD_TOKEN local/secret. Use `npx tgcloud fetch`, `status`, `diff`; ensure target identity and approved payload; full push mirrors all runtime modules and may delete unexpected deployed modules. No --force, no reset, no pull that overwrites work, no webhook changes without approval. Schema push and migration are separate; inspect `npx tgcloud migrate --dry-run` and apply reviewed safe changes separately. Do not execute `tgcloud run` against a real app casually: it can mutate live data and send messages. After authorized deploy, verify fresh fetch/status, actual revision, schema dry-run, static hash/build and webhook. Record browser/device acceptance and rollback baseline separately. Rollback code does not restore database rows; verify available data recovery separately.
