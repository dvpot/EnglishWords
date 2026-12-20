#!/usr/bin/env python3
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FRAMES = Path(__file__).resolve().parent / 'animation-frames'
OUTPUT = ROOT / 'preview-gifs'
OUTPUT.mkdir(parents=True, exist_ok=True)

for name, asset_id, count, duration_ms in [('rain', 'ew-0065', 15, 1500), ('snow', 'ew-0066', 18, 1800)]:
    paths = [FRAMES / f'{name}-{index:02d}.png' for index in range(count)]
    poster_path = ROOT / 'review-webp' / f'{asset_id}.webp'
    with Image.open(poster_path) as opened:
        poster = opened.convert('RGB').resize((320, 320), Image.Resampling.LANCZOS)
    frames = [poster.convert('P', palette=Image.Palette.ADAPTIVE, colors=128)]
    for path in paths:
        with Image.open(path) as opened:
            reduced = opened.convert('RGB').resize((320, 320), Image.Resampling.LANCZOS)
            frames.append(reduced.convert('P', palette=Image.Palette.ADAPTIVE, colors=128))
    destination = OUTPUT / f'{name}.gif'
    frame_ms = round(duration_ms / count)
    durations = [2000, *([frame_ms] * count)]
    frames[0].save(destination, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True, disposal=2)
    with Image.open(destination) as check:
        actual_frames = getattr(check, 'n_frames', 1)
        actual_duration = sum(check.seek(index) or check.info.get('duration', 0) for index in range(actual_frames))
    if actual_frames < max(7, round(count * 0.6)) or actual_frames > count + 1 or abs(actual_duration - (duration_ms + 2000)) > count:
        raise SystemExit(f'{name}: GIF verification failed: {actual_frames} frames, {actual_duration} ms')
    print(f'{name}: {actual_frames} frames including 2 s poster pause, {actual_duration} ms total, 320x320, {destination.stat().st_size} bytes')
