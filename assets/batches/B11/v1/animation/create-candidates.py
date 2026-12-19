import hashlib
import json
from pathlib import Path

import PIL
from PIL import Image, features

ROOT = Path(__file__).resolve().parents[5]
BATCH = ROOT / "assets/batches/B11/v1"
ANIMATION = BATCH / "animation"
PREPARATION = json.loads((BATCH / "qa/preparation-results.json").read_text())
TIMINGS_MS = [400, 500, 600, 1400]
SIZES = [512, 768, 1024]
BACKGROUND = (247, 248, 250)
SCENES = [
    {
        "candidateId": "ew-0117",
        "lemma": "fast",
        "sceneId": "fast-train-translation-v1",
        "meaningRu": "Быстрый пассажирский поезд движется вправо; короткие линии движения остаются сдержанными.",
        "offsetsAt1024Px": [0, 16, 32, 48],
        "motion": "Плавное однонаправленное перемещение всего поезда вправо на 48 px за 1500 ms; затем финальный кадр удерживается 1400 ms.",
    },
    {
        "candidateId": "ew-0118",
        "lemma": "slow",
        "sceneId": "slow-turtle-translation-v1",
        "meaningRu": "Черепаха медленно продвигается вправо; короткая статичная подсказка движения сохранена.",
        "offsetsAt1024Px": [0, 8, 16, 24],
        "motion": "Плавное однонаправленное перемещение всей черепахи вправо на 24 px за 1500 ms; затем финальный кадр удерживается 1400 ms.",
    },
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)


if not features.check("webp"):
    raise RuntimeError("Pillow was built without WebP support")

for scene in SCENES:
    candidate_id = scene["candidateId"]
    static = next(candidate for candidate in PREPARATION["candidates"] if candidate["id"] == candidate_id)
    master_path = ROOT / static["master"]["path"]
    master = Image.open(master_path).convert("RGB")
    if master.size != (1024, 1024):
        raise RuntimeError(f"{candidate_id}: expected a 1024x1024 master")
    if master.getpixel((0, 0)) != BACKGROUND:
        raise RuntimeError(f"{candidate_id}: master background is not normalized to #F7F8FA")

    frame_sources = []
    raster_variants = []
    for size in SIZES:
        base = master if size == 1024 else master.resize((size, size), Image.Resampling.LANCZOS)
        frames = []
        for index, (offset_1024, duration) in enumerate(zip(scene["offsetsAt1024Px"], TIMINGS_MS), start=1):
            offset = round(offset_1024 * size / 1024)
            frame = Image.new("RGB", (size, size), BACKGROUND)
            frame.paste(base, (offset, 0))
            frame_path = ANIMATION / "frames" / candidate_id / str(size) / f"frame-{index:02d}.png"
            save_png(frame, frame_path)
            frames.append(frame)
            if size == 512:
                frame_sources.append({
                    "path": frame_path.relative_to(ROOT).as_posix(),
                    "sha256": sha256(frame_path),
                    "bytes": frame_path.stat().st_size,
                    "width": size,
                    "height": size,
                })

        webp_path = ANIMATION / "webp" / f"{candidate_id}-{size}-q82-one-shot.webp"
        webp_path.parent.mkdir(parents=True, exist_ok=True)
        frames[0].save(
            webp_path,
            format="WEBP",
            save_all=True,
            append_images=frames[1:],
            duration=TIMINGS_MS,
            loop=1,
            quality=82,
            method=4,
            lossless=False,
            exact=True,
        )
        raster_variants.append({
            "path": webp_path.relative_to(ROOT).as_posix(),
            "sha256": sha256(webp_path),
            "bytes": webp_path.stat().st_size,
            "width": size,
            "height": size,
            "kind": "animated-webp",
            "format": "image/webp",
            "frameCount": len(frames),
            "frameDurationsMs": TIMINGS_MS,
            "durationMs": sum(TIMINGS_MS),
            "transitionDurationMs": sum(TIMINGS_MS[:3]),
            "terminalHoldMs": TIMINGS_MS[-1],
            "loopCount": 1,
            "quality": 0.82,
            "encoder": f"Pillow {PIL.__version__} / libwebp {features.version('webp') or 'version unavailable'}, method 4",
        })

        if size == 512:
            preview_path = ANIMATION / "preview" / f"{candidate_id}-{scene['lemma']}.gif"
            preview_path.parent.mkdir(parents=True, exist_ok=True)
            frames[0].save(
                preview_path,
                format="GIF",
                save_all=True,
                append_images=frames[1:],
                duration=TIMINGS_MS,
                optimize=False,
            )
            scene["previewPath"] = preview_path.relative_to(ROOT).as_posix()
            scene["previewSha256"] = sha256(preview_path)

    scene["posterPath"] = static["webp"]["output"]
    scene["posterSha256"] = static["webp"]["sha256"]
    scene["posterBytes"] = static["webp"]["bytes"]
    scene["sourceArtworkPath"] = static["master"]["path"]
    scene["sourceArtworkSha256"] = static["master"]["sha256"]
    scene["frameDurationsMs"] = TIMINGS_MS
    scene["transitionDurationMs"] = sum(TIMINGS_MS[:3])
    scene["terminalHoldMs"] = TIMINGS_MS[-1]
    scene["loopCount"] = 1
    scene["sourceFrames"] = frame_sources
    scene["raster"] = raster_variants

config = {
    "schemaVersion": 1,
    "task": "Task 002B-B11",
    "lifecycle": "Локальные review candidates; не являются runtime-allowlist и не импортированы.",
    "timing": {"frameDurationsMs": TIMINGS_MS, "transitionDurationMs": sum(TIMINGS_MS[:3]), "terminalHoldMs": TIMINGS_MS[-1], "loopCount": 1},
    "quality": {"webpQuality": 0.82, "sizesPx": SIZES, "singleMasterPx": 1024, "upscaling": False},
    "scenes": [
        {key: value for key, value in scene.items() if key not in {"raster", "sourceFrames", "previewSha256", "previewPath"}}
        for scene in SCENES
    ],
}
config_path = ANIMATION / "scene-config.json"
config_path.parent.mkdir(parents=True, exist_ok=True)
config_path.write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n")

result = {
    "schemaVersion": 1,
    "task": "Task 002B-B11",
    "generatedAt": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat().replace("+00:00", "Z"),
    "pillowVersion": PIL.__version__,
    "libwebpVersion": features.version("webp") or "version unavailable",
    "encoderMethod": 4,
    "quality": 0.82,
    "sizesPx": SIZES,
    "scenes": SCENES,
}
qa_path = BATCH / "qa/motion-results.json"
qa_path.parent.mkdir(parents=True, exist_ok=True)
qa_path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({
    "pillowVersion": result["pillowVersion"],
    "libwebpVersion": result["libwebpVersion"],
    "scenes": [{
        "id": scene["candidateId"],
        "preview": scene["previewPath"],
        "variants": [{"path": variant["path"], "bytes": variant["bytes"], "sha256": variant["sha256"]} for variant in scene["raster"]],
    } for scene in SCENES],
}, ensure_ascii=False, indent=2))
