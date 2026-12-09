"""Render the original NEON DIVE opening score and interference."""
from pathlib import Path
import subprocess
import numpy as np

sample_rate = 24000
time = np.arange(55 * sample_rate) / sample_rate
rng = np.random.default_rng(2159)
root = Path(__file__).resolve().parents[1]
phase = 2 * np.pi * time

def envelope(start, end, fade=.7):
    return np.clip((time - start) / fade, 0, 1) * np.clip((end - time) / fade, 0, 1)

def tone(hz, cents=0):
    return np.sin(phase * hz * 2 ** (cents / 1200))

music = np.zeros_like(time)
for start, end, notes in [
    (0, 9.5, (36.71, 55, 87.31)), (7.4, 18.5, (34.65, 51.91, 82.41)),
    (16, 26.4, (32.70, 49, 73.42)), (23.5, 35.1, (36.71, 55, 82.41)),
    (45.7, 55, (36.71, 55, 98))]:
    chord = sum(tone(f, detune) * gain for f, gain in zip(notes, (.19,.072,.054)) for detune in (-5, 5))
    music += chord * envelope(start, end, 2.2) * (.8 + .2 * np.sin(phase * .28))

# Distant rail impacts and an irregular low pulse.
for mid in (5, 8.8, 11.6, 13.1, 16.9, 22.8, 26.6, 28.1, 29.6, 31.1, 32.6, 47.15, 50.1):
    t = np.maximum(0, time - mid)
    strike = np.sin(2 * np.pi * (36 * t + 5.2 * (1 - np.exp(-9 * t)))) + .3 * np.sin(2 * np.pi * 87 * t)
    music += (time >= mid) * np.exp(-7 * t) * strike * .18

white = rng.normal(0, 1, len(time))
wire = white - np.roll(white, 1)
air = np.convolve(white, np.ones(17) / 17, mode='same')
music += air * .064 * (envelope(0, 34, 3) + envelope(46, 55, 2))
for start, end, level in [(33.8, 34.65, .21), (35.4, 40.1, .045), (41.3, 42.07, .15), (42.12, 46.9, .057), (46.65, 47.12, .17)]:
    dial = (wire * .2 + tone(78) * .045 + tone(751) * .018)
    music += envelope(start, end, .08) * level * dial * (.6 + .4 * np.sin(phase * 11)**2)
music = np.tanh(music * 1.7)
delay = np.roll(music, 271)
stereo = np.column_stack((music, .88 * music + .12 * delay))
data = (np.clip(stereo, -1, 1) * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(sample_rate), '-ac', '2',
                '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '80k', str(root / 'src/audio/story-intro.mp3')],
               input=data, check=True)
