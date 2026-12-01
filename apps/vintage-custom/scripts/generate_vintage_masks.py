"""Generate local, approximate garment masks from the private vintage catalog.

Requires Python, Pillow, NumPy and opencv-python-headless. Run from any directory:
    python scripts/generate_vintage_masks.py
Use --ids 123 456 to regenerate only specific products. Source images are read only.
Inspect results visually: foreground/background colors can overlap in these photos.
"""
import argparse
import json
import shutil
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1] / "reference-private" / "vintage-original"


def make_mask(path: Path) -> Image.Image:
    with Image.open(path) as source:
        oriented = ImageOps.exif_transpose(source).convert("RGBA")
    original_alpha = oriented.getchannel("A")
    if original_alpha.getextrema()[0] < 255:
        result = Image.new("RGBA", oriented.size, (255, 255, 255, 255))
        result.putalpha(original_alpha)
        return result
    rgb = np.array(oriented.convert("RGB"))
    height, width = rgb.shape[:2]
    scale = min(1.0, 420 / max(height, width))
    small = cv2.resize(rgb, (round(width * scale), round(height * scale)), interpolation=cv2.INTER_AREA)
    h, w = small.shape[:2]
    # The catalog photos have a margin around the product; the outside is a
    # definite background seed while GrabCut learns foreground and floor colors.
    margin_x, margin_y = max(2, round(w * .025)), max(2, round(h * .025))
    labels = np.zeros((h, w), dtype=np.uint8)
    bg = np.zeros((1, 65), dtype=np.float64)
    fg = np.zeros((1, 65), dtype=np.float64)
    cv2.grabCut(cv2.cvtColor(small, cv2.COLOR_RGB2BGR), labels,
                (margin_x, margin_y, w - 2*margin_x, h - 2*margin_y), bg, fg, 4, cv2.GC_INIT_WITH_RECT)
    mask = np.where((labels == cv2.GC_FGD) | (labels == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # Keep the main garment and close only tiny segmentation pinholes; preserve
    # exterior openings such as the space between sleeves or trouser legs.
    n, components, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        raise ValueError(f"no garment detected: {path.name}")
    main = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    mask = np.where(components == main, 255, 0).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    # Fill tiny isolated pinholes only. A trouser gap can become temporarily
    # enclosed by antialiasing or a narrow fabric bridge and must not be filled.
    flood = mask.copy()
    cv2.floodFill(flood, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 255)
    holes = cv2.bitwise_not(flood)
    count, labels_holes, sizes, _ = cv2.connectedComponentsWithStats(holes, 8)
    for hole in range(1, count):
        if sizes[hole, cv2.CC_STAT_AREA] <= 24:
            mask[labels_holes == hole] = 255
    mask = cv2.resize(mask, (width, height), interpolation=cv2.INTER_LINEAR)
    result = np.full((height, width, 4), 255, dtype=np.uint8)
    result[:, :, 3] = mask
    return Image.fromarray(result, "RGBA")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ids", nargs="*")
    args = parser.parse_args()
    catalog = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
    output = ROOT / "masks"
    output.mkdir(exist_ok=True)
    selected = [item for item in catalog if not args.ids or item["id"] in args.ids]
    failed = []
    for index, item in enumerate(selected, 1):
        try:
            if not item["id"].isdigit() or Path(item["file"]).name != item["file"]:
                raise ValueError("invalid catalog path")
            override = ROOT / "mask-overrides" / (item["id"] + ".png")
            target = output / (item["id"] + ".png")
            if override.is_file():
                with Image.open(ROOT / item["file"]) as source, Image.open(override) as replacement:
                    if replacement.size != ImageOps.exif_transpose(source).size or replacement.mode != "RGBA":
                        raise ValueError("override must be RGBA and match the source dimensions")
                    replacement.load()
                shutil.copyfile(override, target)
            else:
                image = make_mask(ROOT / item["file"])
                image.save(target, optimize=True)
            print(f"{index}/{len(selected)} {item['id']}", flush=True)
        except Exception as error:
            failed.append((item["id"], str(error)))
            print(f"FAILED {item['id']}: {error}", flush=True)
    if failed:
        raise SystemExit(f"{len(failed)} masks failed: {failed}")


if __name__ == "__main__":
    main()
