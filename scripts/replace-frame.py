"""Replace one NEON DIVE atlas frame with an RGBA PNG of the same dimensions."""

import argparse
import json
from pathlib import Path

from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("atlas", choices=("actors", "motion", "props", "gear", "effects"))
parser.add_argument("frame", help="Name in the atlas JSON")
parser.add_argument("png", type=Path, help="Replacement PNG")
args = parser.parse_args()

directory = Path(__file__).resolve().parents[1] / "src" / "art" / "metro"
atlas_path = directory / (args.atlas + ".png")
layout = json.loads(atlas_path.with_suffix(".json").read_text(encoding="utf-8"))
frame = layout["frames"].get(args.frame)
if frame is None:
    parser.error(f"Frame {args.frame!r} is missing from {args.atlas}.json")

box = frame["frame"]
with Image.open(args.png) as source:
    if source.format != "PNG" or source.size != (box["w"], box["h"]):
        parser.error(f"Expected a {box['w']}×{box['h']} PNG")
    replacement = source.convert("RGBA")

with Image.open(atlas_path) as source:
    atlas = source.convert("RGBA")

atlas.paste(replacement, (box["x"], box["y"]))
atlas.save(atlas_path, optimize=True)
