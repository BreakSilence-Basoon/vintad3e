"""Register private vintage photos locally; no network service is involved."""
import argparse
import hashlib
import json
import os
import re
import shutil
import tempfile
from contextlib import contextmanager
from pathlib import Path

from PIL import Image, ImageOps
from generate_vintage_masks import ROOT, make_mask


@contextmanager
def catalog_lock(root):
    # Fail closed when another registration or cutout batch is running.
    lock = root / ".registration.lock"
    fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    try:
        os.write(fd, str(os.getpid()).encode("ascii"))
        os.close(fd)
        yield
    finally:
        lock.unlink(missing_ok=True)


def read_catalog(root):
    with (root / "catalog.json").open(encoding="utf-8") as f:
        rows = json.load(f)
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError("Invalid catalog")
    return rows


def prepare_cutout(source, mask, target):
    with Image.open(source) as im, Image.open(mask) as m:
        original = ImageOps.exif_transpose(im).convert("RGBA")
        alpha = m.convert("RGBA").getchannel("A")
        if original.size != alpha.size:
            raise ValueError(f"Mask dimensions differ from image: {source.name}")
        # A mask may already be the source alpha; do not square translucent edges.
        from PIL import ImageChops
        original.putalpha(ImageChops.darker(original.getchannel("A"), alpha))
        original.save(target, format="PNG")


def register(root, photo, item_id, name, group):
    if not re.fullmatch(r"[0-9]+", item_id) or not name.strip() or not group.strip():
        raise ValueError("ID must contain digits; name and group must be nonempty")
    if not photo.is_file():
        raise ValueError("Photo does not exist")
    with Image.open(photo) as im:
        im.verify()
    with Image.open(photo) as im:
        fmt = im.format
        oriented = ImageOps.exif_transpose(im).convert("RGBA")
        size = oriented.size
        alpha = oriented.getchannel("A")
        has_alpha = alpha.getextrema()[0] < 255
    ext = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}.get(fmt)
    if not ext:
        raise ValueError("Photo must be JPEG, PNG or WebP")
    digest = hashlib.sha256(photo.read_bytes()).hexdigest()
    filename = item_id + ext
    with catalog_lock(root):
        rows = read_catalog(root)
        if any(row.get("id") == item_id or row.get("sha256") == digest for row in rows):
            raise ValueError("ID or original photo already exists in catalog")
        targets = [root / filename, root / "masks" / (item_id + ".png"), root / "cutouts" / (item_id + ".png")]
        if any(path.exists() for path in targets) or any(root.glob(item_id + ".*")):
            raise ValueError("An output file already exists for this ID")
        for folder in (root / "masks", root / "cutouts"):
            folder.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".register-", dir=root) as temporary:
            stage = Path(temporary)
            staged_source, staged_mask, staged_cutout = stage / filename, stage / "mask.png", stage / "cutout.png"
            shutil.copyfile(photo, staged_source)
            if hashlib.sha256(staged_source.read_bytes()).hexdigest() != digest:
                raise ValueError("Photo changed during registration")
            if has_alpha:
                mask = Image.new("RGBA", size, (255, 255, 255, 255))
                mask.putalpha(alpha)
            else:
                mask = make_mask(staged_source)
            mask.save(staged_mask, format="PNG")
            # Mask already incorporates source alpha; avoid multiplying it twice.
            with Image.open(staged_source) as im:
                cutout = ImageOps.exif_transpose(im).convert("RGBA")
                cutout.putalpha(mask.getchannel("A"))
                cutout.save(staged_cutout, format="PNG")
            entry = {"id": item_id, "name": name.strip(), "group": group.strip(), "file": filename,
                     "pixels": list(size), "sha256": digest}
            staged_catalog = stage / "catalog.json"
            staged_catalog.write_text(json.dumps(rows + [entry], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            created = []
            try:
                for source, target in zip((staged_source, staged_mask, staged_cutout), targets):
                    os.replace(source, target)
                    created.append(target)
                # Commit catalog last; interrupted runs may leave orphan files but
                # can never overwrite an existing product or catalog entry.
                os.replace(staged_catalog, root / "catalog.json")
            except Exception:
                for target in created:
                    target.unlink(missing_ok=True)
                raise
    print(f"Registered {item_id}: inspect the mask and cutout before use.")


def build_cutouts(root):
    with catalog_lock(root):
        rows = read_catalog(root)
        folder = root / "cutouts"
        folder.mkdir(exist_ok=True)
        for item in rows:
            item_id, filename = item["id"], item["file"]
            if not re.fullmatch(r"[0-9]+", item_id) or Path(filename).name != filename:
                raise ValueError("Invalid catalog path")
            target = folder / (item_id + ".png")
            with tempfile.NamedTemporaryFile(suffix=".png", dir=folder, delete=False) as tmp:
                temporary = Path(tmp.name)
            try:
                prepare_cutout(root / filename, root / "masks" / (item_id + ".png"), temporary)
                os.replace(temporary, target)
            finally:
                temporary.unlink(missing_ok=True)
        print(f"Built {len(rows)} cutouts from existing masks; inspect results before use.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=ROOT, help="private catalog directory")
    parser.add_argument("--build-cutouts", action="store_true")
    parser.add_argument("--photo", type=Path)
    parser.add_argument("--id")
    parser.add_argument("--name")
    parser.add_argument("--group")
    args = parser.parse_args()
    if args.build_cutouts:
        build_cutouts(args.root)
    elif all([args.photo, args.id, args.name, args.group]):
        register(args.root, args.photo, args.id, args.name, args.group)
    else:
        parser.error("provide --photo, --id, --name and --group, or --build-cutouts")


if __name__ == "__main__":
    main()
