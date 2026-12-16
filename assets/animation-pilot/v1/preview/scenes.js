const BLUE = '#2563EB';
const SLATE = '#344054';

export const animationTiming = Object.freeze({
  autoplayDelayMs: 400,
  motionDurationMs: 1500,
  cyclePauseMs: 2000,
  framesPerSecond: 8,
});

export function createSceneSvg(scene, progress) {
  if (progress === null || !Number.isFinite(progress)) return '';
  const p = Math.max(0, Math.min(1, progress));
  const open = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" aria-hidden="true">';
  if (scene === 'clock') {
    const angle = -Math.PI / 2 + p * Math.PI * 2;
    const x = 256 + Math.cos(angle) * 140;
    const y = 250 + Math.sin(angle) * 140;
    return `${open}<path d="M256 250 L${x.toFixed(2)} ${y.toFixed(2)}" fill="none" stroke="${SLATE}" stroke-width="4.5" stroke-linecap="round"/><circle cx="256" cy="250" r="6" fill="${SLATE}"/></svg>`;
  }
  if (scene === 'eye') {
    const opacity = 0.18 + 0.62 * (0.5 - 0.5 * Math.cos(p * Math.PI * 4));
    return `${open}<ellipse cx="331" cy="236" rx="27" ry="20" fill="none" stroke="${BLUE}" stroke-width="4" opacity="${opacity.toFixed(3)}"/></svg>`;
  }
  if (scene === 'three') {
    const index = Math.min(2, Math.floor(p * 3));
    const phase = p * 3 - index;
    const opacity = 0.45 + 0.4 * Math.sin(phase * Math.PI);
    const centers = [89, 256, 423];
    const cx = centers[index];
    return `${open}<ellipse cx="${cx}" cy="351" rx="66" ry="72" fill="none" stroke="${BLUE}" stroke-width="4" opacity="${opacity.toFixed(3)}"/></svg>`;
  }
  return '';
}
