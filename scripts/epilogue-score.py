"""Render three original score cues for the NEON DIVE epilogues."""
from pathlib import Path
import subprocess
import numpy as np

sample_rate = 26000
root = Path(__file__).resolve().parents[1]
phase = 2 * np.pi
duration = 40
time = np.arange(duration * sample_rate) / sample_rate
rng = np.random.default_rng(2160)
air = np.convolve(rng.normal(0, 1, len(time)), np.ones(72) / 72, mode='same')


def gate(start, end, fade_in=1.6, fade_out=2.2):
    return np.clip((time - start) / fade_in, 0, 1) * np.clip((end - time) / fade_out, 0, 1)


def drone(notes, start, end, motion=.35):
    summed = np.zeros_like(time)
    for index, hz in enumerate(notes):
        wave = np.sin(phase * hz * time + motion * np.sin(phase * (.25 + index * .11) * time))
        overtone = .18 * np.sin(phase * 2.003 * hz * time)
        summed += (wave + overtone) * .17 / (1 + index * .5)
    return summed * gate(start, end, 2.2, 4.1)


def impulse(hz, start, decay, gain=.08):
    age = np.maximum(0, time - start)
    attack = np.minimum(age * 19, 1)
    return gain * attack * np.exp(-age * decay) * (np.sin(phase * hz * age) + .3 * np.sin(phase * hz * 2 * age))


def render(name, left, right, seconds):
    stereo = np.column_stack((left, right))[:int(seconds * sample_rate)]
    pcm = (np.tanh(stereo * 1.65) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(sample_rate),
                    '-ac', '2', '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '80k',
                    str(root / 'src/audio' / f'epilogue-{name}.mp3')], input=pcm, check=True)


hum = drone((35, 51.9, 69.3), 0, 18)
exits = sum(impulse(hz, start, 1.1, .07) for hz, start in [(73, 9.5), (54.8, 12.6), (42, 16)])
render('silence', hum + exits + air * .07 * gate(0, 18), hum * .91 + np.roll(exits, 186) + air * .06 * gate(0, 18), 37)

voices = drone((48.99, 73.42, 98, 116.54), 0, 15, .95)
voices += drone((43.65, 65.40, 87.31, 130.81), 13, 30, .7)
voices += drone((48.99, 73.42, 98, 146.83), 24, 37, .9)
calls = sum(impulse(hz, start, 1.65, .063) for hz, start in
            [(293.7, 5), (196, 8), (261.6, 11.6), (329.6, 17), (293.7, 21.4), (392, 29.4), (293.7, 32)])
render('open-line', voices + calls, np.roll(voices, 123) + np.roll(calls, 431), 37)

bridge = drone((41.2, 61.74, 73.42), 0, 19, .24) + drone((36.71, 55, 82.4), 16, 29, .45)
bridge += drone((41.2, 61.74, 82.4, 110), 27, 40, .28)
motif = sum(impulse(hz, start, .83, .079) for hz, start in
            [(164.81, 10.1), (185, 13), (146.8, 17.7), (123.47, 22.4), (164.81, 29), (185, 32)])
render('boundary', bridge + motif + air * .045 * gate(8, 36),
       np.roll(bridge, 210) + np.roll(motif, 434) + air * .038 * gate(8, 36), 40)
