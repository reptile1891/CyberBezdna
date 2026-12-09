"""Extract and optimize the original NEON DIVE storyboard and portraits."""
from pathlib import Path
from PIL import Image, ImageOps

art = Path(__file__).resolve().parents[1] / 'src/art/story'
sheets = {
    'erebus': ('intro', (848, 476), ['city', 'station', 'isolation']),
    'descent': ('intro', (848, 476), ['workbench', 'receiver', 'airlock']),
    'shelter': ('portraits', (400, 400), ['kira', 'vera', 'mark']),
}
for sheet, (folder, size, names) in sheets.items():
    source = art / 'source' / f'{sheet}.png'
    if not source.exists():
        continue
    (art / folder).mkdir(exist_ok=True)
    with Image.open(source) as image:
        half_w, half_h = image.width // 2, image.height // 2
        for index, name in enumerate(names):
            x, y = index % 2 * half_w, index // 2 * half_h
            frame = image.crop((x + 2, y + 2, x + half_w - 2, y + half_h - 2)).convert('RGB')
            # Keep the whole height of the cinematic frames and preserve hard pixel edges.
            frame = ImageOps.fit(frame, size, method=Image.Resampling.NEAREST)
            frame.save(art / folder / f'{name}.webp', quality=92, method=6)
