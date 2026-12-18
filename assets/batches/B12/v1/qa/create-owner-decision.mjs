import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const manifest = JSON.parse(readFileSync(resolve(rootDir, 'assets/batches/B12/v1/manifest.json'), 'utf8'));
const rows = manifest.candidates.map((item) => `| ${item.id} | ${item.lemma} | ${item.assets.reviewWebp.path} | \`${item.assets.reviewWebp.sha256}\` | ожидается |`).join('\n');
const body = [
  '# B12 — отдельное решение владельца по SHA-256',
  '',
  '**Статус: ожидается.** Независимый Review принял 9/9 кандидатов по точным SHA; его результат и галерея находятся в [B12_REVIEW.md](B12_REVIEW.md). Эта таблица подготовлена для отдельного решения владельца. CI и независимый Review сами по себе не являются разрешением на импорт.',
  '',
  'Для каждого ID отдельно укажите `approved` или `rejected`, отметьте, что решение относится к указанному пути и полному SHA-256, и добавьте проверяющего и дату UTC. Не утверждённые по точному SHA файлы импортировать нельзя. При изменении кандидата потребуется новое решение.',
  '',
  '| ID | Слово | Review WebP | SHA-256 | Решение владельца |',
  '|---|---|---|---|---|',
  rows,
  '',
  '| Утвердил(а) | Время UTC | Решение относится к этим неизменённым файлам |',
  '|---|---|---|',
  '| — | — | — |',
  '',
  'До заполнения этой таблицы B12 остаётся вне `app/public`; production manifest не изменяется, импорт не запускается.',
  '',
].join('\n');
writeFileSync(resolve(rootDir, 'docs/content/B12_OWNER_DECISION.md'), body);
console.log(JSON.stringify({ ownerDecisionDocument: 'docs/content/B12_OWNER_DECISION.md', status: 'pending', candidateCount: manifest.candidates.length }, null, 2));
