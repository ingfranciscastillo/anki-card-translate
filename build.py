"""Build dist/card_translate.ankiaddon for AnkiWeb.

AnkiWeb wants the add-on files at the root of the zip, without the folder name.
Run: python3 build.py
"""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "card_translate"
DIST = ROOT / "dist"
SKIP_DIRS = {"__pycache__"}
SKIP_FILES = {"meta.json", ".DS_Store"}


def main() -> None:
    version = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))["human_version"]
    DIST.mkdir(exist_ok=True)
    out = DIST / "card_translate.ankiaddon"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for path in sorted(SRC.rglob("*")):
            rel = path.relative_to(SRC)
            if path.is_dir() or path.name in SKIP_FILES or SKIP_DIRS & set(rel.parts):
                continue
            z.write(path, rel.as_posix())
    names = zipfile.ZipFile(out).namelist()
    print(f"Built {out.relative_to(ROOT)} (version {version}, {len(names)} files)")
    for name in names:
        print("  " + name)


if __name__ == "__main__":
    main()
