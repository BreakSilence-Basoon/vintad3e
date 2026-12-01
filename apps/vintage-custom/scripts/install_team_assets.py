"""Restore verified Break Silence team assets into a fresh local checkout."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import re
from tempfile import TemporaryDirectory
from zipfile import ZipFile


def digest(path):
    with path.open("rb") as stream:
        result = sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(chunk)
        return result.hexdigest()


def member_path(name):
    path = PurePosixPath(name)
    if (len(path.parts) < 2 or path.parts[0] != "reference-private"
            or ".." in path.parts or "\\" in name or ":" in name
            or path.suffix.lower() not in {".json", ".jpg", ".webp", ".png"}):
        raise ValueError(f"Unexpected asset path: {name}")
    return Path(*path.parts[1:])


def install(package, destination):
    manifest = json.loads((package / "team-assets.json").read_text(encoding="utf-8"))
    if manifest.get("version") != 1 or not manifest.get("archives"):
        raise ValueError("Unsupported or empty asset manifest")
    archives = []
    for part in manifest["archives"]:
        name = part["file"]
        if not re.fullmatch(r"vintage-[a-z-]+-\d+\.zip", name):
            raise ValueError(f"Unexpected archive name: {name}")
        archive = package / name
        if (not archive.is_file() or archive.stat().st_size != part["bytes"]
                or digest(archive) != part["sha256"]):
            raise ValueError(f"Missing or changed archive: {name}")
        archives.append((archive, part["files"]))

    if destination.is_symlink():
        raise ValueError(f"Destination is a symbolic link: {destination}")
    destination.mkdir(parents=True, exist_ok=True)
    destination = destination.resolve()
    with TemporaryDirectory(dir=destination.parent, prefix=".vintage-assets-") as temp:
        staging = Path(temp)
        seen = set()
        additions = []
        for archive, expected_count in archives:
            with ZipFile(archive) as bundle:
                members = bundle.infolist()
                if len(members) != expected_count:
                    raise ValueError(f"Unexpected member count: {archive.name}")
                for member in members:
                    rel = member_path(member.filename)
                    if rel in seen or member.is_dir():
                        raise ValueError(f"Duplicate or invalid entry: {rel}")
                    seen.add(rel)
                    target = destination / rel
                    if target.resolve() != target:
                        raise ValueError(f"Asset destination resolves elsewhere: {rel}")
                    data = bundle.read(member)
                    if target.exists():
                        if not target.is_file() or digest(target) != sha256(data).hexdigest():
                            raise ValueError(f"Existing local file differs: {target}")
                        continue
                    staged = staging / rel
                    staged.parent.mkdir(parents=True, exist_ok=True)
                    staged.write_bytes(data)
                    additions.append(rel)
        for rel in additions:
            target = destination / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            # Linking the staged file creates the destination atomically and never
            # replaces a local file created after the preflight.
            target.hardlink_to(staging / rel)
    print(f"{len(seen)} assets verified, {len(additions)} installed in {destination}")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Folder containing team-assets.json and all ZIP parts")
    parser.add_argument("--to", type=Path, default=Path(__file__).resolve().parents[1] / "reference-private")
    arguments = parser.parse_args()
    install(arguments.package, arguments.to)
