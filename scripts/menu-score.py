"""Synthesize 'Ночная частота', the original NEON DIVE menu score (NumPy + FFmpeg)."""
from pathlib import Path
import subprocess

import numpy as np

RATE = 32000
BPM = 132
BARS = 80
BEAT = 60 / BPM
LENGTH = round(BARS * 4 * BEAT * RATE)
TAU = np.pi * 2
OUT = Path(__file__).resolve().parents[1] / 'src/audio/music-menu.mp3'

# Bass roots, sustained voicings and brighter inversions for the arpeggiator.
CHORDS = {
    'F#m': (30, (54, 57, 61, 68), (61, 66, 69, 73, 68)),
    'D': (38, (50, 57, 61, 66), (62, 66, 69, 73, 74)),
    'A': (33, (52, 57, 61, 71), (64, 69, 73, 76, 71)),
    'E': (40, (52, 56, 59, 66), (59, 64, 68, 71, 66)),
    'Bm': (35, (47, 54, 57, 62), (62, 66, 71, 74, 69)),
    'C#7': (37, (49, 53, 56, 62), (61, 65, 68, 71, 74)),
}
HOME = ('F#m', 'F#m', 'D', 'D', 'A', 'A', 'E', 'C#7')
ANSWER = ('Bm', 'Bm', 'D', 'D', 'F#m', 'A', 'E', 'C#7')
LIFT = ('D', 'D', 'E', 'E', 'Bm', 'Bm', 'C#7', 'C#7')
PROGRESSION = HOME + HOME + ANSWER + ANSWER + HOME + ANSWER + LIFT + HOME + ANSWER + HOME

# Offset, MIDI note and duration in quarter notes. The dotted pickup is the hook.
HOOK = (
    ((.5, 73, .65), (1.25, 76, .24), (1.75, 78, 1.53), (3.5, 76, .38)),
    ((0, 73, .73), (1.5, 69, .48), (2.5, 68, 1.34)),
    ((.5, 73, .65), (1.25, 76, .24), (1.75, 78, 1.44), (3.5, 81, .38)),
    ((0, 76, .74), (1, 74, .44), (2, 73, 1.7)),
    ((.5, 69, .52), (1.25, 73, .26), (1.75, 76, 1.44), (3.5, 78, .35)),
    ((0, 76, .62), (1.5, 73, .76), (2.75, 71, .4), (3.25, 69, .58)),
    ((.5, 68, .55), (1.25, 71, .32), (1.75, 76, 1.42), (3.5, 74, .41)),
    ((0, 73, .70), (1.25, 71, .50), (2, 65, 1.29), (3.5, 68, .44)),
)
COUNTER = (
    ((0, 71, 1.2), (1.5, 74, .4), (2.25, 78, .82)), ((.5, 76, .6), (1.75, 74, .9), (3.25, 69, .4)),
    ((.5, 73, .55), (1.25, 74, .35), (2, 78, 1.48)), ((0, 81, .62), (1, 78, .62), (2.5, 76, .93)),
    ((.5, 73, .65), (1.25, 76, .28), (1.75, 78, 1.52)), ((.5, 81, .63), (1.75, 83, .60), (3, 85, .72)),
    ((0, 83, .72), (1.5, 80, .72), (2.5, 76, 1.23)), ((0, 77, .70), (1, 74, .45), (2, 73, 1.5)),
)


def time(seconds):
    return np.arange(round(seconds * RATE), dtype=np.float64) / RATE


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def envelope(t, attack, release, decay=9):
    fade_in = np.sin(np.minimum(1, t / attack) * np.pi / 2) ** 2
    fade_out = np.sin(np.minimum(1, (t[-1] - t) / release) * np.pi / 2) ** 2
    return fade_in * fade_out * np.exp(-t / decay)


def texture(rng, t, low, high):
    freq = np.fft.rfftfreq(len(t), 1 / RATE)
    response = np.minimum(1, freq / low) ** 4 / np.sqrt(1 + (freq / high) ** 8)
    signal = np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t))) * response, len(t))
    return signal / np.std(signal)


def oscillator(t, pitch, partials, cutoff, detune=0):
    phase = TAU * hz(pitch + detune) * t
    limit = min(len(partials), int(.44 * RATE / hz(pitch + detune)))
    return sum(gain * np.sin(phase * harmonic) / (1 + (harmonic / cutoff) ** 4)
               for harmonic, gain in enumerate(partials[:limit], 1))


def bass(note, beats, bite):
    t = time(beats * BEAT + .048)
    cutoff = 2.8 + bite * 6 * np.exp(-t / .09)
    saw = tuple((-1) ** (k + 1) / k for k in range(1, 13))
    split = oscillator(t, note + 12, saw, cutoff, -.075) + .58 * oscillator(t, note + 12, saw, cutoff, .078)
    pulse = oscillator(t, note, (1, 0, .48, 0, .28, 0, .16), 5)
    body = np.tanh(.98 * split + .47 * pulse) * .75
    return (.57 * np.sin(TAU * hz(note) * t) + body) * envelope(t, .008, .048, .32 + .44 * beats)


def analog(note, beats, voice, drift=0):
    seconds = beats * BEAT
    t = time(seconds)
    if voice == 'pad':
        cutoff = 3.2 + .75 * np.sin(TAU * .36 * t + drift)
        partials = (1, .52, .31, .12, .12, .04)
        wave = .59 * oscillator(t, note, partials, cutoff, -.11) + .41 * oscillator(t, note, partials, cutoff, .135)
        return wave * envelope(t, .21, min(.49, seconds/3))
    if voice == 'arp':
        cutoff = 2.1 + 4.8 * np.exp(-t / .065)
        wave = oscillator(t, note, (1, .5, .47, .12, .17, .08, .045), cutoff)
        return wave * envelope(t, .008, .038, .13)
    # Doubled analog lead, with delayed vibrato and a dark lower octave.
    bent = TAU * hz(note) * t + .26 * (1 - np.exp(-t / .30)) * np.sin(TAU * 5.2 * t)
    vibrato = .60 * np.sin(bent) + .19 * np.sin(2*bent) + .11 * np.sin(3*bent)
    cutoff = 3.1 + 4.4 * np.exp(-t / .22)
    chorus = oscillator(t, note, (1,.48,.30,.23,.15,.11,.08,.07), cutoff, .104)
    wave = .59 * vibrato + .37 * chorus + .18 * np.sin(bent/2)
    return np.tanh(1.48 * wave) * envelope(t, .027, min(.127, seconds*.42), .93)


def drums(rng):
    t = time(.34)
    phase = TAU * (49*t + 2.63*(1-np.exp(-42*t)))
    kick = (.95*np.tanh(1.75*np.sin(phase)) + .065*texture(rng,t,1700,7050)*np.exp(-t/.008))
    kick *= envelope(t,.0018,.047,.108)
    t = time(.24)
    body = .38*np.sin(TAU*(155*t + 2.9*(1-np.exp(-15*t))))*np.exp(-t/.051)
    snaps = sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/.033),0)*g for d,g in ((0,.84),(.013,.52),(.028,.39)))
    snare = (body + .45*texture(rng,t,560,7800)*snaps) * envelope(t,.002,.048)
    sounds = {'kick':kick, 'snare':snare}
    for name,length,low,high,decay in (('hat',.09,6050,14000,.026),('open',.23,4750,13500,.073),
                                      ('steel',.29,1200,6700,.082),('glitch',.125,850,5900,.034)):
        t = time(length)
        signal = texture(rng,t,low,high)*.58
        if name in ('steel','glitch'):
            signal += sum(np.sin(TAU*f*t)*g for f,g in ((512,.31),(731,.21),(1522,.13),(2977,.08)))
        if name=='glitch':
            signal *= .18 + .82*(np.sin(TAU*48*t)>0)
        sounds[name] = signal*envelope(t,.003,.022,decay)
    t=time(1.35)
    sounds['rise'] = texture(rng,t,660,7300)*envelope(t,1.22,.075)
    return sounds


def put(track, at, signal, gain, pan=0):
    offset = round(at * BEAT * RATE) % LENGTH
    first = min(LENGTH - offset, len(signal))
    for channel, side in enumerate((-1, 1)):
        level = gain * np.sqrt((1 + pan * side) / 2)
        track[offset:offset+first,channel] += level * signal[:first]
        track[:len(signal)-first,channel] += level * signal[first:]


def reflected(track, taps):
    wet = track.copy()
    for delay, gain, swap in taps:
        shifted = track[:,::-1] if swap else track
        wet += gain * np.roll(shifted, round(delay * RATE), axis=0)
    return wet


def render():
    kit = drums(np.random.default_rng(21592186))
    percussion, low, pad, arp, lead, pump = [np.zeros((LENGTH,2),dtype=np.float32) for _ in range(6)]
    duck = np.exp(-time(.25)/.061)*envelope(time(.25),.004,.018)
    breakbeat = ((0,1.5,2.25,3.5),(0,.75,2,2.75),(0,1.5,2.5,3.25),(0,1.25,2.5,3.75))
    for bar, chord in enumerate(PROGRESSION):
        root, voicing, pitches = CHORDS[chord]
        at = 4*bar
        intro, interlude, build = bar < 8, 24 <= bar < 32, 48 <= bar < 56
        full = 56 <= bar < 72
        outro = bar >= 72
        half = interlude or 48 <= bar < 52
        kicks = (0,2.5) if half else breakbeat[bar%4]
        if full and bar%4 < 2:
            kicks = (0,1,2,2.75,3.5)
        if bar in (7,23,31,55,71):
            kicks = (0,) if bar in (31,55) else (0,1.5,2)
        for i, step in enumerate(kicks):
            put(percussion,at+step,kit['kick'],.54 if i==0 or full else .45)
            put(pump,at+step,duck,.87)
        for step in ((2,) if half else (1,3)):
            put(percussion,at+step,kit['snare'],.31 if full else .26,-.04)
        for i, step in enumerate((.5,1.5,2.5,3.5) if half else (.25,.52,1.02,1.55,2.03,2.52,3.26,3.55)):
            name = 'open' if step in (.52,2.52) and (full or bar%4==2) else 'hat'
            put(percussion,at+step,kit[name],(.13 if i%2 else .079)*(.70 if half else 1),(-1)**i*.42)
        if bar%2==1:
            put(percussion,at+3.74,kit['steel'],.14,.36)
        if bar%8 in (3,7):
            for i,step in enumerate((2.72,3.18,3.50,3.75)):
                put(percussion,at+step,kit['snare' if i%2 else 'glitch'],.085+i*.023,(-1)**i*.45)
        if bar in (7,23,31,47,55,71,79):
            put(percussion,at+4-len(kit['rise'])/RATE/BEAT,kit['rise'],.12 if bar!=55 else .20,.23)

        rhythm = ((0,.60,0),(.75,.24,0),(1.5,.42,12),(2.25,.44,0),(3,.24,0),(3.5,.30,7))
        if bar%2:
            rhythm = ((0,.44,0),(.63,.28,0),(1.25,.33,7),(2,.55,0),(3.02,.27,12),(3.52,.26,0))
        if half or intro and bar<2 or outro and bar>=76:
            rhythm = ((0,1.45,0),(2.65,.78,0))
        for step,length,interval in rhythm:
            put(low,at+step,bass(root+interval,length,.91 if full else .62),.44 if full else .39)
        if not intro or bar>=2:
            for i,note in enumerate(voicing):
                put(pad,at-.14+i*.018,analog(note,4.52,'pad',i),.080 if full or interlude else .065,(i-1.5)*.49)
        if 4 <= bar < 76 and not half:
            order = (0,1,2,4,0,2,3,1) if bar%2==0 else (0,3,2,1,4,2,1,3)
            for i in range(16 if full or build else 12):
                if i%8==7 and not full:
                    continue
                length = .29 if i%3==0 else .19
                note = pitches[order[i%8]] + (12 if full and i%8==6 else 0)
                put(arp,at+i*.25+(i%2)*.018,analog(note,length,'arp'),.090 if full else .065,(-1)**i*.57)
        line = ()
        if 8<=bar<24 or full:
            line = (HOOK if 8<=bar<16 or 56<=bar<64 else COUNTER)[bar%8]
        elif 32<=bar<48 and (bar<40 or bar%2==0):
            line = tuple((start,note-12,length) for start,note,length in COUNTER[bar%8])
        elif 52<=bar<56:
            line = (((0,74,1.3),(2,76,1.06)),((0,78,1.22),(2,81,.9)),
                    ((0,77,1.2),(2,80,1.2)),((0,85,1.85),(2.75,80,.72)))[bar-52]
        elif bar in (6,7,26,29,72,74,78):
            line = HOOK[bar%8][:2]
        for i,(start,note,length) in enumerate(line):
            put(lead,at+start,analog(note,length,'lead'),.28 if full else .205,(-1)**i*.14)
            if full and length>1:
                put(lead,at+start+.035,analog(note-12,length,'lead'),.13,.37)

    music_space = reflected(lead, ((BEAT*.75,.25,True),(BEAT*1.5,.14,False),(BEAT*2.25,.08,True),(.043,.079,True),(.071,.058,False)))
    music_space += reflected(arp, ((BEAT*.75,.27,True),(BEAT*1.5,.13,False),(.031,.07,True)))
    # Irregular, short cross-channel taps give the pads a shallow room without masking the beat.
    music_space += reflected(pad, ((.029,.11,True),(.061,.09,False),(.089,.070,True),(.127,.052,True),(.163,.035,False),(.197,.026,True)))
    t = np.arange(LENGTH)/LENGTH
    bed = (.009*np.sin(TAU*round(54*LENGTH/RATE)*t) + .004*np.sin(TAU*round(81*LENGTH/RATE)*t))*(.72+.28*np.cos(TAU*16*t))
    mix = percussion + low*(1-.41*pump) + music_space*(1-.2*pump) + bed[:,None]
    mix -= np.mean(mix,axis=0)
    # Give the MP3 filter bank a smooth boundary. Each tail already wraps onto the next downbeat.
    seam = round(.008 * RATE)
    ease = np.sin(np.linspace(0,np.pi/2,seam))**2
    mix[:seam] *= ease[:,None]
    mix[-seam:] *= ease[::-1,None]
    # A single static gain leaves headroom for MP3 overshoot and preserves the arrangement's dynamics.
    mix *= 10**(-2.2/20) / np.max(np.abs(mix))
    return mix


def main():
    audio = render()
    pcm = (audio*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','2',
                    '-i','pipe:0','-c:a','libmp3lame','-b:a','160k','-write_xing','1','-metadata',
                    'title=NEON DIVE — Ночная частота',str(OUT)],input=pcm,check=True)
    print(f'{OUT.name}: {BARS} bars at {BPM} BPM, {LENGTH / RATE:.3f} seconds')


if __name__ == '__main__':
    main()
