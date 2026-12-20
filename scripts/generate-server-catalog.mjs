import { readFileSync, writeFileSync } from 'node:fs';

const mode = process.argv[2];
if (mode !== '--write' && mode !== '--check') {
  throw new Error('Usage: node scripts/generate-server-catalog.mjs --write|--check');
}

const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const entries = catalog.entries.map(({ id, category }) => ({ id, category }));
const ids = new Set(entries.map(({ id }) => id));
const approvedAssets = manifest.assets.filter((asset) => asset.status === 'approved');

if (entries.length !== 150 || ids.size !== entries.length) throw new Error('Server catalog must retain 150 unique starter entries');
if (approvedAssets.length !== 150 || approvedAssets.some((asset) => !ids.has(asset.id))) {
  throw new Error('All 150 starter entries must retain their approved static assets');
}

const output = `// Generated from data/content/starter-v1.json by scripts/generate-server-catalog.mjs. Do not edit by hand.\nexport const catalogEntries = Object.freeze(${JSON.stringify(entries, null, 2)});\n`;
const destination = new URL('../tgcloud/lib/catalog.js', import.meta.url);

if (mode === '--write') {
  writeFileSync(destination, output);
  process.stdout.write(`Generated ${entries.length} server catalog entries.\n`);
} else {
  const current = readFileSync(destination, 'utf8');
  if (current !== output) throw new Error('tgcloud/lib/catalog.js is stale; regenerate it from the approved content catalog');
  process.stdout.write(`Server catalog projection matches ${entries.length} approved entries.\n`);
}
