#!/usr/bin/env python3
import hashlib
import json
import argparse
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
QA = Path(__file__).resolve().parent
FRAMES = QA / 'animation-frames'
OUTPUT = ROOT / 'preview-gifs'
OUTPUT.mkdir(parents=True, exist_ok=True)

SCENES = {
    'ew-0071': 'go',
    'ew-0072': 'come',
    'ew-0073': 'get',
    'ew-0074': 'give',
    'ew-0075': 'take',
    'ew-0085': 'write',
}
parser = argparse.ArgumentParser()
parser.add_argument('--only', action='append', choices=SCENES, help='Rebuild selected GIF(s) and preserve other verified result rows.')
args = parser.parse_args()
selected_ids = args.only or list(SCENES)
previous_results = []
results_by_id = {}
results_path = QA / 'gif-results.json'
if args.only and results_path.exists():
    previous_results = json.loads(results_path.read_text(encoding='utf-8'))
    results_by_id.update({item['id']: item for item in previous_results if item['id'] not in selected_ids})

for asset_id in selected_ids:
    scene = SCENES[asset_id]
    paths = [FRAMES / f'{asset_id}-{index:02d}.png' for index in range(15)]
    poster_path = ROOT / 'review-webp' / f'{asset_id}.webp'
    with Image.open(poster_path) as opened:
        poster = opened.convert('RGB').resize((320, 320), Image.Resampling.LANCZOS)
    frames = [poster.convert('P', palette=Image.Palette.ADAPTIVE, colors=128)]
    for path in paths:
        with Image.open(path) as opened:
            frame = opened.convert('RGB').resize((320, 320), Image.Resampling.LANCZOS)
            frames.append(frame.convert('P', palette=Image.Palette.ADAPTIVE, colors=128))
    destination = OUTPUT / f'{asset_id}-{scene}.gif'
    durations = [2000, *([100] * len(paths))]
    frames[0].save(destination, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True, disposal=2)
    with Image.open(destination) as check:
        actual_frames = getattr(check, 'n_frames', 1)
        actual_duration = 0
        frame_durations = []
        for index in range(actual_frames):
            check.seek(index)
            duration = check.info.get('duration', 0)
            frame_durations.append(duration)
            actual_duration += duration
    expected_duration = 3500
    if actual_frames < 8 or actual_frames > len(paths) + 1 or abs(actual_duration - expected_duration) > 150:
        raise SystemExit(f'{asset_id}: GIF verification failed: {actual_frames} frames, {actual_duration} ms')
    if frame_durations[0] != 2000 or abs(sum(frame_durations[1:]) - 1500) > 150:
        raise SystemExit(f'{asset_id}: expected a 2000 ms poster followed by 1500 ms movement, got {frame_durations}')
    data = destination.read_bytes()
    results_by_id[asset_id] = {
        'id': asset_id,
        'scene': scene,
        'path': destination.relative_to(ROOT).as_posix(),
        'sha256': hashlib.sha256(data).hexdigest(),
        'bytes': len(data),
        'width': 320,
        'height': 320,
        'frameCount': actual_frames,
        'totalDurationMs': actual_duration,
        'posterFirstFrameMs': frame_durations[0],
        'motionDurationMs': sum(frame_durations[1:]),
        'motionFrameCount': len(paths),
    }
    print(f'{asset_id}: {actual_frames} frames including 2 s poster hold, {actual_duration} ms total, 320x320, {len(data)} bytes')

results = [results_by_id[asset_id] for asset_id in SCENES if asset_id in results_by_id]
results_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
