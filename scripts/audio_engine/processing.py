"""Circular offline effects. Delay and room tails wrap over the musical loop."""
import numpy as np
from .instruments import RATE


def filter_audio(signal, low=25, high=15000):
    frequency = np.fft.rfftfreq(len(signal), 1 / RATE)
    response = (1 - np.exp(-(frequency / low) ** 4)) / np.sqrt(1 + (frequency / high) ** 8)
    return np.fft.irfft(np.fft.rfft(signal, axis=0) * response[:, None], len(signal), axis=0).astype(np.float32)


def process(signal, settings, beat):
    signal = filter_audio(signal, settings.get('lowcut', 25), settings.get('cutoff', 15000))
    drive = settings.get('saturation', 0)
    if drive:
        signal = np.tanh(signal * (1 + drive)) / (1 + drive * .6)
    chorus = settings.get('chorus', 0)
    if chorus:
        indices = np.arange(len(signal))
        cycles = max(1, round(len(signal) / RATE * .31))
        wet = np.empty_like(signal)
        for channel in range(2):
            delay = RATE * (.017 + .003 * np.sin(2 * np.pi * cycles * indices / len(signal) + channel * 1.7))
            position = (indices - delay) % len(signal)
            before = position.astype(np.int64)
            fraction = position - before
            wet[:, channel] = signal[before, channel] * (1 - fraction) + signal[(before + 1) % len(signal), channel] * fraction
        signal += chorus * wet
    dry = signal.copy()
    delay = settings.get('delay', 0)
    for repeat in range(1, 5):
        if delay:
            signal += delay ** repeat * np.roll(dry[:, ::-1] if repeat % 2 else dry, round(beat * .75 * repeat * RATE), axis=0)
    room = settings.get('reverb', 0)
    for offset, level in ((.029,.30),(.047,.27),(.073,.22),(.109,.18),(.157,.14),(.211,.10),(.293,.075),(.397,.05)):
        signal += room * level * np.roll(dry[:, ::-1], round(offset * RATE), axis=0)
    return signal


def master(signal, threshold=.65, ratio=2, gain_db=0):
    # Stereo-linked block envelope with circular attack/release smoothing.
    block = 256
    padding = (-len(signal)) % block
    padded = np.pad(signal, ((0, padding), (0, 0)), mode='wrap')
    peaks = np.max(np.abs(padded.reshape(-1, block, 2)), axis=(1, 2))
    reduction = np.minimum(1, (np.maximum(peaks, 1e-8) / threshold) ** (1 / ratio - 1))
    gain = 1.0
    smooth = np.empty_like(reduction)
    for _ in range(2):
        for i, target in enumerate(reduction):
            coefficient = .65 if target < gain else .045
            gain += coefficient * (target - gain)
            smooth[i] = gain
    positions = np.arange(len(signal)) / block
    envelope = np.interp(positions, np.arange(len(smooth)), smooth, period=len(smooth))
    signal *= envelope[:, None]
    signal -= signal.mean(axis=0)
    # Tiny boundary taper protects MP3's analysis filter bank without an audible pause.
    edge = round(.006 * RATE)
    ramp = np.sin(np.linspace(0, np.pi / 2, edge)) ** 2
    signal[:edge] *= ramp[:, None]
    signal[-edge:] *= ramp[::-1, None]
    signal *= 10 ** ((-2 + gain_db) / 20) / max(np.max(np.abs(signal)), 1e-8)
    return signal
