import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateAnimationCandidateBundle, validateMarkupAllowlist } from '../scripts/validate-animation-candidates.mjs';

const clockSvg = readFileSync(new URL('../assets/animation-pilot/002c-b/v1/ew-0040-clock/clock-tick.svg', import.meta.url), 'utf8');
const threeSvg = readFileSync(new URL('../assets/animation-pilot/002c-b/v1/ew-0133-three/three-count.svg', import.meta.url), 'utf8');

test('002C-B candidate manifests, provenance, posters, scene timing, and SHA bindings are valid', () => {
  assert.deepEqual(validateAnimationCandidateBundle(), []);
});

test('clock SVG allowlist rejects active content and backwards motion', () => {
  assert.ok(validateMarkupAllowlist(clockSvg.replace('</svg>', '<script>alert(1)</script></svg>'), 'ew-0040').length > 0);
  assert.ok(validateMarkupAllowlist(clockSvg.replace('rotate(6deg)', 'rotate(-6deg)'), 'ew-0040').some((error) => error.includes('0-to-6-degree')));
  assert.ok(validateMarkupAllowlist(clockSvg.replace('1000ms linear 1 both', '1000ms linear infinite both'), 'ew-0040').length > 0);
});

test('three SVG allowlist requires exactly the three complete canonical apple bounds', () => {
  assert.deepEqual(validateMarkupAllowlist(threeSvg, 'ew-0133'), []);
  assert.ok(validateMarkupAllowlist(threeSvg.replace(/<rect\b[^>]*\/>/, ''), 'ew-0133').some((error) => error.includes('no extra vector objects')));
  assert.ok(validateMarkupAllowlist(threeSvg.replace('</svg>', '<g class="extra"><circle cx="256" cy="256" r="12" fill="#D9485F" /></g></svg>'), 'ew-0133')
    .some((error) => error.includes('no extra vector objects')));
  assert.ok(validateMarkupAllowlist(threeSvg.replace('800ms 1 both', '0ms 1 both'), 'ew-0133').some((error) => error.includes('left-to-right delay')));
});
