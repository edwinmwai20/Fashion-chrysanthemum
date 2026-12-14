"""Shrink the site photos for phones.

Usage (from the site folder, next to images/):
    pip install pillow
    python3 optimize-images.py

Originals are copied to images-original/ first. Each photo in images/ is then
resized so its longest side is at most 1400px and saved again as a JPEG
(quality 80, progressive). File names stay the same, so no HTML changes needed.
"""
import shutil
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path("images")
BACKUP = Path("images-original")
MAX_SIDE = 1400

if not SRC.is_dir():
    raise SystemExit("Run this from the folder that contains images/")
if not BACKUP.exists():
    shutil.copytree(SRC, BACKUP)

before = after = 0
for f in sorted(SRC.iterdir()):
    if f.suffix.lower() not in {".jpg", ".jpeg"}:
        continue
    before += f.stat().st_size
    img = ImageOps.exif_transpose(Image.open(BACKUP / f.name)).convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    img.save(f, "JPEG", quality=80, optimize=True, progressive=True)
    after += f.stat().st_size
    print(f"{f.name}: {img.width}x{img.height}")
print(f"Total: {before/1e6:.1f} MB -> {after/1e6:.1f} MB")