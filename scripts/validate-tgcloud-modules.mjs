import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

const root = resolve('tgcloud');
const allowedDirectories = new Set(['endpoints', 'handlers', 'lib', 'tasks']);
const entryDirectories = new Set(['endpoints', 'handlers', 'tasks']);
const errors = [];
const modules = [];

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = resolve(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

if (!existsSync(resolve(root, 'schema.js'))) errors.push('tgcloud/schema.js is required');

for (const file of walk(root)) {
  const fromRoot = relative(root, file);
  const firstSegment = fromRoot.split(sep)[0];
  const source = readFileSync(file, 'utf8');
  modules.push(fromRoot);

  if (!file.endsWith('.js')) errors.push(`${fromRoot}: only JavaScript runtime modules are allowed`);
  if (fromRoot !== 'schema.js' && !allowedDirectories.has(firstSegment)) errors.push(`${fromRoot}: unsupported Telegram Serverless module location`);
  if (entryDirectories.has(firstSegment) && fromRoot.split(sep).length !== 2) errors.push(`${fromRoot}: ${firstSegment}/ modules must be flat`);
  if (/(^|[/\\])(?:test|tests|__tests__)(?:[/\\]|$)|\.(?:test|spec)\.js$/i.test(fromRoot)) errors.push(`${fromRoot}: tests must stay outside tgcloud/`);
  if (/\b(?:process|require|__dirname|__filename)\b/.test(source)) errors.push(`${fromRoot}: Node.js globals are unavailable in Telegram Serverless`);

  const imports = [...source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^;\n]*?\s+from\s*)?['"]([^'"]+)['"]/g)].map((match) => match[1]);
  const dynamicImports = [...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)].map((match) => match[1]);
  for (const specifier of [...imports, ...dynamicImports]) {
    if (specifier === 'sdk' || specifier.startsWith('sdk/')) continue;
    if (!specifier.startsWith('.')) {
      errors.push(`${fromRoot}: unsupported runtime package import ${specifier}`);
      continue;
    }
    if (!specifier.endsWith('.js')) errors.push(`${fromRoot}: relative runtime imports must include .js (${specifier})`);
    const target = resolve(dirname(file), specifier);
    const targetRelative = relative(root, target);
    if (targetRelative.startsWith(`..${sep}`) || targetRelative === '..' || !targetRelative) {
      errors.push(`${fromRoot}: relative import escapes tgcloud/ (${specifier})`);
    } else if (!existsSync(target)) {
      errors.push(`${fromRoot}: relative import does not resolve (${specifier})`);
    }
  }
}

if (errors.length > 0) {
  process.stderr.write(`${errors.join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Telegram Serverless module validation passed: ${modules.length} modules; SDK and local .js imports only.\n`);
}
