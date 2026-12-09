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

# Epilogue sheets share the same two-by-two framing as the storyboard.
epilogues = art / 'epilogues'
epilogues.mkdir(exist_ok=True)
for name in ('silence', 'open-line', 'boundary'):
    source = art / 'source' / f'epilogue-{name}.png'
    if not source.exists():
        continue
    with Image.open(source) as image:
        half_w, half_h = image.width // 2, image.height // 2
        for index in range(2):
            x = index * half_w
            panel = image.crop((x + 3, 3, x + half_w - 3, half_h - 3)).convert('RGB')
            frame = ImageOps.fit(panel, (848, 476), method=Image.Resampling.NEAREST, centering=(.5, .47))
            frame.save(epilogues / f'{name}-{index + 1}.webp', quality=92, method=6)

source = art / 'source' / 'finale-core.png'
if source.exists():
    with Image.open(source) as image:
        frame = ImageOps.fit(image.convert('RGB'), (960, 540), method=Image.Resampling.NEAREST)
        frame.save(epilogues / 'core.webp', quality=92, method=6)
