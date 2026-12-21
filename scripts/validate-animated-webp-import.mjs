import { validateAnimatedWebpImportState } from './animated-webp-import.mjs';

try {
  process.stdout.write(`${JSON.stringify(validateAnimatedWebpImportState(), null, 2)}\n`);
} catch (error) {
  process.stderr.write(`Animated WebP validation failed: ${error.message}\n`);
  process.exitCode = 1;
}
