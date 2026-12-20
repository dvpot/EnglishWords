import assert from 'node:assert/strict';

export function readWebpChunks(bytes) {
  const data = Buffer.from(bytes);
  if (data.length < 12 || data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('invalid WebP RIFF header');
  }
  if (data.readUInt32LE(4) + 8 !== data.length) throw new Error('WebP RIFF length does not match file length');
  const chunks = [];
  for (let offset = 12; offset < data.length;) {
    if (offset + 8 > data.length) throw new Error('truncated WebP chunk header');
    const fourcc = data.toString('ascii', offset, offset + 4);
    const length = data.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + length;
    const paddedEnd = end + (length % 2);
    if (paddedEnd > data.length) throw new Error(`truncated ${fourcc} chunk`);
    chunks.push({ fourcc, payload: data.subarray(start, end), bytes: data.subarray(offset, paddedEnd) });
    offset = paddedEnd;
  }
  return chunks;
}

export function inspectAnimatedWebp(bytes) {
  const chunks = readWebpChunks(bytes);
  const vp8x = chunks.find(({ fourcc }) => fourcc === 'VP8X')?.payload;
  const anim = chunks.find(({ fourcc }) => fourcc === 'ANIM')?.payload;
  const frames = chunks.filter(({ fourcc }) => fourcc === 'ANMF');
  if (!vp8x || vp8x.length !== 10 || (vp8x[0] & 0x02) === 0) throw new Error('missing animated VP8X header');
  if (!anim || anim.length !== 6) throw new Error('missing ANIM chunk');
  if (frames.length < 2) throw new Error('animation requires at least two ANMF frames');
  const width = 1 + vp8x.readUIntLE(4, 3);
  const height = 1 + vp8x.readUIntLE(7, 3);
  const frameDetails = frames.map(({ payload }, index) => {
    if (payload.length < 16) throw new Error(`ANMF ${index} is shorter than its frame header`);
    const x = payload.readUIntLE(0, 3) * 2;
    const y = payload.readUIntLE(3, 3) * 2;
    const frameWidth = 1 + payload.readUIntLE(6, 3);
    const frameHeight = 1 + payload.readUIntLE(9, 3);
    if (frameWidth === 0 || frameHeight === 0 || x + frameWidth > width || y + frameHeight > height) {
      throw new Error(`ANMF ${index} frame bounds exceed canvas`);
    }
    const durationMs = payload.readUIntLE(12, 3);
    if (durationMs === 0) throw new Error(`ANMF ${index} has zero duration`);
    const flags = payload[15];
    if ((flags & 0xfc) !== 0) throw new Error(`ANMF ${index} has nonzero reserved flags`);
    const frameData = payload.subarray(16);
    if (frameData.length < 8) throw new Error(`ANMF ${index} has no image data`);
    return { x, y, width: frameWidth, height: frameHeight, durationMs, flags };
  });
  const durations = frameDetails.map(({ durationMs }) => durationMs);
  return {
    width,
    height,
    frameCount: frames.length,
    durationMs: durations.reduce((sum, value) => sum + value, 0),
    durations,
    frameDetails,
    loopCount: anim.readUInt16LE(4),
  };
}
