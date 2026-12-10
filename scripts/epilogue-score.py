"""Render the original NEON DIVE epilogue score using the main audio synthesizer."""
from pathlib import Path
from runpy import run_path


if __name__ == '__main__':
    run_path(str(Path(__file__).with_name('render-audio.py')))['render_epilogues']()
