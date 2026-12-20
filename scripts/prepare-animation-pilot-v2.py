#!/usr/bin/env python3
"""Build dev-only Task 002C-A v2 frames, sprites, and raster candidates."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, features


ROOT = Path(__file__).resolve().parents[1]
PILOT = ROOT / "assets/animation-pilot/v2"
SOURCE_DIR = PILOT / "source"
FRAME_DIR = PILOT / "frames"
POSTER_DIR = PILOT / "posters"
SPRITE_DIR = PILOT / "sprites"
ANIMATED_DIR = PILOT / "animated"
PAPER = (247, 248, 250)
BLUE = (37, 99, 235)
RED = (217, 72, 95)

GENERATED_SOURCES = {
    "ew-0074": ("attempt-2", "give"),
    "ew-0089": ("attempt-2", "walk"),
    "ew-0093": ("attempt-2", "open"),
    "ew-0119": ("attempt-2", "full"),
    # Attempt 1 is used as the source because it depicts a ball; attempt 2
    # changed the requested ball into an apple and did not show upward travel.
    "ew-0149": ("attempt-1", "up"),
}

STORYBOARD_FRAMES = {
    "ew-0074": [300, 350, 450, 1400],
    "ew-0089": [350, 350, 350, 350],
    "ew-0093": [300, 350, 450, 1400],
    "ew-0149": [300, 350, 450, 1400],
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGBA").save(path, format="PNG", optimize=True)


def save_webp(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(path, format="WEBP", quality=82, method=4)


def crop_storyboard(path: Path) -> list[Image.Image]:
    image = Image.open(path).convert("RGB")
    if image.size != (1254, 1254):
        raise ValueError(f"{path}: expected 1254×1254 ImageGen output, got {image.size}")
    outer, gutter = 16, 16
    cell = (image.width - (outer * 2) - gutter) // 2
    cells = []
    for x, y in [(outer, outer), (outer + cell + gutter, outer),
                 (outer, outer + cell + gutter),
                 (outer + cell + gutter, outer + cell + gutter)]:
        frame = image.crop((x, y, x + cell, y + cell)).resize((512, 512), Image.Resampling.LANCZOS)
        pixels = frame.load()
        for py in range(frame.height):
            for px in range(frame.width):
                r, g, b = pixels[px, py]
                if max(abs(r - PAPER[0]), abs(g - PAPER[1]), abs(b - PAPER[2])) < 12:
                    pixels[px, py] = PAPER
        cells.append(frame)
    return cells


def move_ball_up(frame: Image.Image) -> tuple[list[Image.Image], dict[str, list[int]]]:
    """Separate the generated ball from the flat backdrop and translate it over one fixed platform."""
    source = frame.convert("RGB")
    pixels = source.load()
    red_points = []
    for y in range(30, 390):
        for x in range(20, 492):
            r, g, b = pixels[x, y]
            if r > 145 and r > g * 1.35 and r > b * 1.30:
                red_points.append((x, y))
    if len(red_points) < 500:
        raise ValueError("up: generated source does not contain a sufficiently large red ball")
    x0 = min(x for x, _ in red_points) - 8
    y0 = min(y for _, y in red_points) - 8
    x1 = max(x for x, _ in red_points) + 9
    y1 = max(y for _, y in red_points) + 9
    if y1 >= 410:
        raise ValueError(f"up: detected ball overlaps the platform boundary: {(x0, y0, x1, y1)}")

    # Use the median background color from the panel corners and keep the
    # platform pixels below the ball unchanged.
    corner_samples = [pixels[x, y] for x, y in [(4, 4), (507, 4), (4, 507), (507, 507)]]
    bg = tuple(sorted(sample[channel] for sample in corner_samples)[len(corner_samples) // 2]
               for channel in range(3))
    base = Image.new("RGB", source.size, bg)
    draw = ImageDraw.Draw(base)
    # Preserve the platform and its shadow as a fixed piece of generated art.
    platform_top = 414
    base.paste(source.crop((0, platform_top, 512, 512)), (0, platform_top))

    ball = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    ball_pixels = ball.load()
    for by in range(ball.height):
        for bx in range(ball.width):
            r, g, b = pixels[x0 + bx, y0 + by]
            distance = max(abs(r - bg[0]), abs(g - bg[1]), abs(b - bg[2]))
            alpha = 0 if distance < 18 else min(255, int((distance - 12) * 5))
            ball_pixels[bx, by] = (r, g, b, alpha)

    frames = []
    offsets = [0, 16, 32, 48]
    for offset in offsets:
        canvas = base.copy().convert("RGBA")
        canvas.alpha_composite(ball, (x0, y0 - offset))
        frames.append(canvas.convert("RGB"))
    return frames, {"ballBoundsPx": [x0, y0, x1, y1], "upwardOffsetsPx": offsets,
                    "fixedPlatformTopPx": platform_top}


def make_clock_frames(master_path: Path, size: int) -> list[Image.Image]:
    base = Image.open(master_path).convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
    scale = size / 512
    center_x, center_y, hand_length = 256 * scale, 250 * scale, 136 * scale
    frames = []
    for angle in [0, 1.5, 3, 4.5, 6]:
        image = base.convert("RGBA")
        draw = ImageDraw.Draw(image)
        import math
        radians = math.radians(-90 + angle)
        tip = (center_x + math.cos(radians) * hand_length,
               center_y + math.sin(radians) * hand_length)
        width = max(2, round(3 * scale))
        draw.line((center_x, center_y, *tip), fill=RED, width=width)
        radius = max(2, round(4 * scale))
        draw.ellipse((center_x - radius, center_y - radius,
                      center_x + radius, center_y + radius), fill=RED)
        frames.append(image.convert("RGB"))
    return frames


THREE_BOUNDS = [
    (27, 171, 173, 345),
    (179, 171, 331, 345),
    (337, 171, 485, 345),
]


def make_three_frames(master_path: Path, size: int) -> list[Image.Image]:
    base = Image.open(master_path).convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
    scale = size / 512
    states = [0, 1, 2, 3]
    frames = []
    for count in states:
        image = base.convert("RGBA")
        overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        for x0, y0, x1, y1 in THREE_BOUNDS[:count]:
            box = tuple(round(value * scale) for value in (x0, y0, x1, y1))
            width = max(2, round(3 * scale))
            draw.rounded_rectangle(box, radius=round(22 * scale),
                                   outline=(*BLUE, 230), fill=(*BLUE, 24), width=width)
        image.alpha_composite(overlay)
        frames.append(image.convert("RGB"))
    return frames


def write_sprite(frames: list[Image.Image], path: Path) -> None:
    sprite = Image.new("RGB", (512 * len(frames), 512), PAPER)
    for index, frame in enumerate(frames):
        sprite.paste(frame.convert("RGB"), (512 * index, 0))
    save_webp(sprite, path)


def write_animation(frames: list[Image.Image], durations: list[int], loop: int, path: Path) -> None:
    if len(frames) != len(durations):
        raise ValueError(f"{path}: frame/duration count mismatch")
    path.parent.mkdir(parents=True, exist_ok=True)
    frames[0].convert("RGB").save(
        path, format="WEBP", save_all=True,
        append_images=[frame.convert("RGB") for frame in frames[1:]],
        duration=durations, loop=loop, quality=82, method=4,
    )


def record(path: Path) -> dict[str, object]:
    with Image.open(path) as image:
        return {"path": path.relative_to(ROOT).as_posix(), "sha256": sha256(path),
                "bytes": path.stat().st_size, "width": image.width, "height": image.height,
                "frameCount": getattr(image, "n_frames", 1)}


def main() -> None:
    for directory in (FRAME_DIR, POSTER_DIR, SPRITE_DIR, ANIMATED_DIR):
        directory.mkdir(parents=True, exist_ok=True)

    source_art: dict[str, dict[str, object]] = {}
    for word_id, (attempt, lemma) in GENERATED_SOURCES.items():
        storyboard = SOURCE_DIR / attempt / f"{word_id}-storyboard.png"
        source_art[word_id] = {"source": storyboard.relative_to(ROOT).as_posix(),
                               "sourceSha256": sha256(storyboard), "attempt": attempt,
                               "candidateLemma": lemma}
        frames = crop_storyboard(storyboard)
        transform = None
        if word_id == "ew-0149":
            frames, transform = move_ball_up(frames[0])
        for index, frame in enumerate(frames, 1):
            save_png(frame, FRAME_DIR / word_id / f"frame-{index:02}.png")
        poster_path = POSTER_DIR / f"{word_id}.webp"
        save_webp(frames[0], poster_path)
        source_art[word_id]["frames"] = [record(FRAME_DIR / word_id / f"frame-{index:02}.png")
                                           for index in range(1, len(frames) + 1)]
        source_art[word_id]["poster"] = record(poster_path)
        if transform:
            source_art[word_id]["postProcess"] = transform
        if word_id != "ew-0119":
            write_sprite(frames, SPRITE_DIR / f"{word_id}-4frame-sprite.webp")
            source_art[word_id]["sprite"] = record(SPRITE_DIR / f"{word_id}-4frame-sprite.webp")
            durations = STORYBOARD_FRAMES[word_id]
            loop = 0 if word_id == "ew-0089" else 1
            animation_path = ANIMATED_DIR / f"{word_id}-512-q82-{'loop' if loop == 0 else 'one-shot'}.webp"
            write_animation(frames, durations, loop, animation_path)
            source_art[word_id]["animated"] = record(animation_path)

    approved = {
        "ew-0040": ROOT / "app/public/assets/vocabulary/ew-0040.webp",
        "ew-0133": ROOT / "app/public/assets/vocabulary/ew-0133.webp",
    }
    for word_id, poster_path in approved.items():
        master_path = ROOT / "assets/batches/B04/v1/master/ew-0040.png" if word_id == "ew-0040" else ROOT / "assets/pilot/v1/master/ew-0133.png"
        durations = [250, 250, 250, 250, 1000] if word_id == "ew-0040" else [400, 400, 400, 1200]
        source_art.setdefault(word_id, {})
        for size in (512, 768, 1024):
            frames = make_clock_frames(master_path, size) if word_id == "ew-0040" else make_three_frames(master_path, size)
            if size == 512:
                source_frames = []
                for index, frame in enumerate(frames, 1):
                    frame_path = FRAME_DIR / word_id / "512" / f"frame-{index:02}.png"
                    save_png(frame, frame_path)
                    source_frames.append(record(frame_path))
                source_art[word_id]["frames"] = source_frames
            path = ANIMATED_DIR / f"{word_id}-{size}-q82-one-shot.webp"
            write_animation(frames, durations, 1, path)
            source_art[word_id].setdefault("animated", []).append(record(path))
        source_art[word_id]["poster"] = {"path": poster_path.relative_to(ROOT).as_posix(),
                                         "sha256": sha256(poster_path), "bytes": poster_path.stat().st_size,
                                         "width": 512, "height": 512, "frameCount": 1}

    build = {
        "task": "Task 002C-A",
        "sourcePipeline": {"tool": "Pillow", "pillowVersion": Image.__version__,
                           "libwebpVersion": features.version("webp"), "quality": 82, "method": 4,
                           "sourceFrameRule": "four equal storyboard cells; no generated master is enlarged",
                           "animatedLoopSemantics": "0=infinite, 1=one-shot"},
        "entries": source_art,
    }
    output = PILOT / "asset-build.json"
    output.write_text(json.dumps(build, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"pillowVersion": Image.__version__, "libwebpVersion": features.version("webp"),
                      "entries": len(source_art), "assetBuild": output.relative_to(ROOT).as_posix()}, indent=2))


if __name__ == "__main__":
    main()
