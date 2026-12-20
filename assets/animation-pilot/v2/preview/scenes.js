const SVG_NS = 'http://www.w3.org/2000/svg';

export const animationTiming = Object.freeze({ autoplayDelayMs: 400 });

export const geometry = Object.freeze({
  clock: Object.freeze({ centerX: 256, centerY: 250, startAngleDeg: 0, endAngleDeg: 6 }),
  three: Object.freeze([
    Object.freeze({ id: 'apple-left', x: 27, y: 171, width: 146, height: 174 }),
    Object.freeze({ id: 'apple-center', x: 179, y: 171, width: 152, height: 174 }),
    Object.freeze({ id: 'apple-right', x: 337, y: 171, width: 148, height: 174 }),
  ]),
});

function svgElement(name, attributes) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

export function mountTrustedScene(sceneId, target) {
  target.replaceChildren();
  if (sceneId === 'clock-tick-v2') {
    const svg = svgElement('svg', { viewBox: '0 0 512 512', role: 'presentation', 'aria-hidden': 'true' });
    const hand = svgElement('line', {
      x1: geometry.clock.centerX, y1: geometry.clock.centerY,
      x2: geometry.clock.centerX, y2: 114,
      stroke: '#D9485F', 'stroke-width': 3.5, 'stroke-linecap': 'round',
      transform: `rotate(0 ${geometry.clock.centerX} ${geometry.clock.centerY})`,
    });
    const hub = svgElement('circle', {
      cx: geometry.clock.centerX, cy: geometry.clock.centerY, r: 4,
      fill: '#D9485F',
    });
    svg.append(hand, hub);
    target.append(svg);
    return {
      render(progress) {
        const p = Math.max(0, Math.min(1, progress));
        const angle = geometry.clock.startAngleDeg + p * (geometry.clock.endAngleDeg - geometry.clock.startAngleDeg);
        hand.setAttribute('transform', `rotate(${angle.toFixed(3)} ${geometry.clock.centerX} ${geometry.clock.centerY})`);
      },
      destroy() { target.replaceChildren(); },
    };
  }

  if (sceneId === 'three-count-v2') {
    const svg = svgElement('svg', { viewBox: '0 0 512 512', role: 'presentation', 'aria-hidden': 'true' });
    const marks = geometry.three.map((box) => {
      const mark = svgElement('rect', {
        x: box.x, y: box.y, width: box.width, height: box.height,
        rx: 22, fill: '#2563EB', 'fill-opacity': 0.1,
        stroke: '#2563EB', 'stroke-width': 3.5,
      });
      mark.setAttribute('visibility', 'hidden');
      svg.append(mark);
      return mark;
    });
    target.append(svg);
    return {
      render(progress) {
        const count = Math.min(3, Math.floor(Math.max(0, Math.min(1, progress)) * 4));
        marks.forEach((mark, index) => mark.setAttribute('visibility', index < count ? 'visible' : 'hidden'));
      },
      destroy() { target.replaceChildren(); },
    };
  }

  throw new Error(`unsupported trusted animation scene: ${sceneId}`);
}

export function renderSceneSvg(sceneId, progress) {
  const p = Math.max(0, Math.min(1, progress));
  if (sceneId === 'clock-tick-v2') {
    const angle = (geometry.clock.startAngleDeg + p * (geometry.clock.endAngleDeg - geometry.clock.startAngleDeg)).toFixed(3);
    return `<svg xmlns="${SVG_NS}" width="512" height="512" viewBox="0 0 512 512" aria-hidden="true"><line x1="256" y1="250" x2="256" y2="114" stroke="#D9485F" stroke-width="3.5" stroke-linecap="round" transform="rotate(${angle} 256 250)"/><circle cx="256" cy="250" r="4" fill="#D9485F"/></svg>`;
  }
  if (sceneId === 'three-count-v2') {
    const count = Math.min(3, Math.floor(p * 4));
    const marks = geometry.three.slice(0, count).map((box) => `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="22" fill="#2563EB" fill-opacity="0.1" stroke="#2563EB" stroke-width="3.5"/>`).join('');
    return `<svg xmlns="${SVG_NS}" width="512" height="512" viewBox="0 0 512 512" aria-hidden="true">${marks}</svg>`;
  }
  throw new Error(`unsupported trusted animation scene: ${sceneId}`);
}
