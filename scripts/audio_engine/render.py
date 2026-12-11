"""Data-driven NEON DIVE Audio Engine. Run through scripts/music-engine.py."""
import argparse
from functools import lru_cache
import json
from pathlib import Path
import subprocess
import numpy as np
from .instruments import RATE, drum_voices, voice
from .processing import process, master

ROOT = Path(__file__).resolve().parents[2]


def place(track, offset, sound, level, pan):
    offset %= len(track)
    if sound.ndim == 1:
        sound = np.column_stack((sound, sound))
    sound = sound * (level * np.sqrt((1 + np.array([-pan, pan])) / 2))
    for start in range(0, len(sound), len(track)):
        part = sound[start:start + len(track)]
        first = min(len(track) - offset, len(part))
        track[offset:offset + first] += part[:first]
        track[:len(part) - first] += part[first:]


def render(score):
    bpm = score['bpm']
    if not 40 <= bpm <= 240:
        raise ValueError('bpm must be between 40 and 240')
    if not score['sections'] or any(not isinstance(s['bars'], int) or s['bars'] < 1 for s in score['sections']):
        raise ValueError('Sections require a positive integer number of bars')
    beat = 60 / bpm
    bars = sum(section['bars'] for section in score['sections'])
    length = round(bars * 4 * beat * RATE)
    rng = np.random.default_rng(score['seed'])
    kits = [drum_voices(rng, variant) for variant in (0, 3, -2)]
    mix = np.zeros((length, 2), np.float32)
    pump = np.zeros(length, np.float32)
    tracks = score['tracks']
    chord_book = score['chords']
    tonic = score['tonic']
    # Detect kick events first so sidechain is independent of JSON track order.
    start_bar = 0
    for section in score['sections']:
        for name, part in section['parts'].items():
            if tracks[name]['instrument'] != 'kit':
                continue
            for bar in range(section['bars']):
                pattern_name = part['patterns'][bar % len(part['patterns'])]
                if bar == section['bars'] - 1 and part.get('fill'):
                    pattern_name = part['fill']
                for at, sound, _, velocity in score['patterns'][pattern_name]:
                    if sound == 'kick' and velocity > 0:
                        offset = round(((start_bar + bar) * 4 + at) * beat * RATE)
                        count = min(round(.25 * RATE), length - offset)
                        pump[offset:offset + count] = np.maximum(pump[offset:offset + count], np.exp(-np.arange(count) / (RATE * .078)))
        start_bar += section['bars']

    @lru_cache(maxsize=256)
    def pitched(kind, note, duration, brightness):
        return voice(kind, note, duration * beat, brightness).astype(np.float32)

    for name, config in tracks.items():
        track = np.zeros_like(mix)
        bar_index = 0
        for section in score['sections']:
            part = section['parts'].get(name)
            if part is None:
                bar_index += section['bars']
                continue
            pattern_names = part['patterns']
            harmony = section['harmony']
            for local_bar in range(section['bars']):
                absolute_bar = bar_index + local_bar
                chord = chord_book[harmony[local_bar % len(harmony)]]
                pattern = score['patterns'][pattern_names[local_bar % len(pattern_names)]]
                if local_bar == section['bars'] - 1 and part.get('fill'):
                    pattern = score['patterns'][part['fill']]
                for event in pattern:
                    at, value, duration, velocity = event
                    if not 0 <= at < 4 or duration <= 0 or not 0 <= velocity <= 1:
                        raise ValueError(f'Invalid event in {name}: {event}')
                    position = (absolute_bar * 4 + at) * beat
                    offset = round(position * RATE)
                    progress = (local_bar + at / 4) / section['bars']
                    brightness = round(float(np.interp(progress, [0, 1], part.get('brightness', [1, 1]))), 1)
                    gain = float(np.interp(progress, [0, 1], part.get('gain', [1, 1])))
                    if config['instrument'] == 'kit':
                        sound = kits[(local_bar + int(at * 4)) % len(kits)][value]
                        pan = {'hat': .26, 'open': -.22, 'steel': -.4, 'glitch': .45}.get(value, 0)
                    else:
                        pan = config.get('pan', 0)
                        if config.get('mode') == 'chord':
                            notes = [tonic + note + value for note in chord['voicing']]
                        elif config.get('mode') == 'bass':
                            notes = [tonic + chord['root'] + value]
                        elif config.get('mode') == 'arp':
                            notes = [tonic + chord['arp'][value % len(chord['arp'])]]
                        else:
                            notes = [tonic + value]
                        sound = sum(pitched(config['instrument'], note, duration, brightness) for note in notes)
                    place(track, offset, sound, config['level'] * velocity * gain, pan)
            bar_index += section['bars']
        track = process(track, config.get('effects', {}), beat)
        track *= (1 - config.get('sidechain', 0) * pump[:, None])
        mix += track
        print(f"  {name}", flush=True)
    return master(mix, **score.get('master', {}))


def export(score, output):
    signal = render(score)
    if not np.all(np.isfinite(signal)):
        raise ValueError('Non-finite audio')
    output.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2',
                    '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '192k', '-write_xing', '1',
                    '-metadata', f"title={score['title']}", '-metadata', 'artist=NEON DIVE', str(output)],
                   input=signal.astype('<f4').tobytes(), check=True)
    print(f'{output}: {len(signal) / RATE:.3f}s at {score["bpm"]} BPM', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scores', nargs='+', type=Path)
    parser.add_argument('--output-dir', type=Path, default=ROOT / 'docs/music/audio-engine')
    args = parser.parse_args()
    for path in args.scores:
        score = json.loads(path.read_text())
        export(score, args.output_dir / f'{path.stem}.mp3')
