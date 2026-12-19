#!/usr/bin/env python3
"""Build deterministic 1024px masters from preserved ImageGen source PNGs."""

from pathlib import Path
from hashlib import sha256
import json
from statistics import median
from PIL import Image, __version__ as pillow_version

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "source"
MASTER = ROOT / "master"
TARGET = (247, 248, 250)  # #F7F8FA
IDS = [f"ew-{number:04d}" for number in range(51, 61)]


def main() -> None:
    MASTER.mkdir(parents=True, exist_ok=True)
    records = []
    for item_id in IDS:
        source_path = SOURCE / f"{item_id}.png"
        with Image.open(source_path) as opened:
            source_size = opened.size
            source_mode = opened.mode
            source_metadata = sorted(opened.info.keys())
            image = opened.convert("RGB")
        if image.width != image.height:
            raise SystemExit(f"{item_id}: source is not square: {image.size}")

        corners = [
            image.getpixel((0, 0)),
            image.getpixel((image.width - 1, 0)),
            image.getpixel((0, image.height - 1)),
            image.getpixel((image.width - 1, image.height - 1)),
        ]
        offsets = tuple(round(TARGET[channel] - median(pixel[channel] for pixel in corners)) for channel in range(3))
        channels = image.split()
        normalized = Image.merge(
            "RGB",
            tuple(
                channel.point([max(0, min(255, value + offsets[index])) for value in range(256)])
                for index, channel in enumerate(channels)
            ),
        )
        master = normalized.resize((1024, 1024), Image.Resampling.LANCZOS)
        patch_size = 16
        pixels = master.load()
        for x0, y0 in ((0, 0), (1024 - patch_size, 0), (0, 1024 - patch_size), (1024 - patch_size, 1024 - patch_size)):
            for y in range(y0, y0 + patch_size):
                for x in range(x0, x0 + patch_size):
                    pixels[x, y] = TARGET
        output_path = MASTER / f"{item_id}.png"
        master.save(output_path, format="PNG", optimize=True)
        source_sha = sha256(source_path.read_bytes()).hexdigest()
        master_sha = sha256(output_path.read_bytes()).hexdigest()
        output_corners = [
            master.getpixel((0, 0)),
            master.getpixel((1023, 0)),
            master.getpixel((0, 1023)),
            master.getpixel((1023, 1023)),
        ]
        if any(max(abs(pixel[channel] - TARGET[channel]) for channel in range(3)) > 3 for pixel in output_corners):
            raise SystemExit(f"{item_id}: normalized background corners outside #F7F8FA ±3: {output_corners}")
        records.append({
            "id": item_id,
            "source": {
                "path": f"source/{item_id}.png",
                "sha256": source_sha,
                "width": source_size[0],
                "height": source_size[1],
                "mode": source_mode,
                "metadataKeys": source_metadata,
            },
            "master": {
                "path": f"master/{item_id}.png",
                "sha256": master_sha,
                "width": 1024,
                "height": 1024,
                "mode": "RGB",
                "channelOffsets": list(offsets),
                "flatCornerPatchPx": patch_size,
                "cornerPixels": [list(pixel) for pixel in output_corners],
            },
        })
        print(f"{item_id}: offsets={offsets}; corners={output_corners}; output={output_path}")
    (ROOT / "master-build.json").write_text(json.dumps({
        "tool": "Pillow",
        "version": pillow_version,
        "command": "python3 assets/batches/B06/v2/prepare-master.py",
        "resize": "LANCZOS to 1024x1024 RGB",
        "backgroundNormalization": {
            "target": "#F7F8FA",
            "method": "add a deterministic per-channel offset computed from the median of the four source corner pixels; set a 16x16 flat patch at each empty corner to #F7F8FA after resize",
            "flatCornerPatchPx": 16,
            "maximumCornerDeviation": 3,
        },
        "items": records,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
