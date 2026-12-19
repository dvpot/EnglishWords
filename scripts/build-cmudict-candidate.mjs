import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CMUDICT_LICENSE_SHA256,
  buildCMUDictCandidate,
  candidateWords,
  parseCMUDict,
} from './cmudict-ipa.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [sourcePath, outputPath = 'data/content/cmudict-ipa-candidate-v1.json'] = process.argv.slice(2);
if (!sourcePath) {
  throw new Error('Usage: node scripts/build-cmudict-candidate.mjs <pinned-cmudict.dict> [output.json]');
}

const sourceText = readFileSync(resolve(sourcePath), 'utf8');
const licenseText = readFileSync(resolve(root, 'data/content/CMUDICT-LICENSE.txt'));
const licenseSha256 = createHash('sha256').update(licenseText).digest('hex');
if (licenseSha256 !== CMUDICT_LICENSE_SHA256) {
  throw new Error(`CMUdict license SHA-256 mismatch: expected ${CMUDICT_LICENSE_SHA256}, got ${licenseSha256}`);
}
const catalog = JSON.parse(readFileSync(resolve(root, 'data/content/starter-v1.json'), 'utf8'));
const candidate = buildCMUDictCandidate(candidateWords(catalog), parseCMUDict(sourceText), sourceText);
writeFileSync(resolve(root, outputPath), `${JSON.stringify(candidate, null, 2)}\n`);
console.log(`CMUdict IPA candidate written: ${candidate.entries.length} entries; ${candidate.source.dictionarySha256}`);
