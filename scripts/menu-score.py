"""Synthesize the modern mix of 'Ночная частота' (NumPy + FFmpeg)."""
from functools import lru_cache
from pathlib import Path
import subprocess

import numpy as np

RATE = 44100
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


SAW = tuple((-1) ** (k + 1) / k for k in range(1, 21))
PULSE = (1, .24, .38, .08, .20, .04, .14, .025, .09)
TRIANGLE = (1, 0, -.111, 0, .04, 0, -.018)


@lru_cache(maxsize=96)
def bass(note, beats, bite):
    t = time(beats * BEAT + .065)
    phase = TAU * hz(note) * t
    # Keep the sub and low mid centered. Only the upper-octave voices spread left and right.
    sub = (1.13*np.sin(phase) - .13*np.sin(phase*3))*envelope(t,.012,.065,.75+.48*beats)
    cutoff = 2.1 + (4.4 + 3.2*bite)*np.exp(-t/.117)
    pulse = oscillator(t, note, (0,1,.46,0,.26,0,.16), 5.2)
    saw = oscillator(t,note+12,SAW,cutoff)
    center = .60*np.tanh(1.16*saw+.59*pulse)*envelope(t,.005,.056,.39+.32*beats)
    stereo_env = envelope(t,.013,.046,.16+.31*beats)
    sides = []
    for sign in (-1,1):
        edge = oscillator(t,note+24,SAW,cutoff,sign*.138)
        voice = np.tanh(1.72*edge) * (.13 + .18*bite) * stereo_env
        sides.append(sub + center + voice)
    return np.column_stack(sides)


@lru_cache(maxsize=160)
def analog(note, beats, voice, drift=0):
    seconds = beats * BEAT
    t = time(seconds)
    if voice == 'pad':
        slow = np.sin(TAU*(.28+drift*.019)*t+drift*.9)
        core = .45*oscillator(t,note,TRIANGLE,3.8) + .23*oscillator(t,note,SAW,4.4,-.038)
        shape = envelope(t,.24,min(.56,seconds/3))
        sides = []
        for sign in (-1,1):
            cutoff = 4.7 + sign*.9*slow + .67*np.sin(TAU*.71*t+drift)
            sidesaw = oscillator(t,note,SAW,cutoff,sign*.129)
            halo = oscillator(t,note+12,TRIANGLE,2.8,sign*.172)
            sides.append(np.tanh((core+.38*sidesaw+.19*halo)*1.13)*shape)
        return np.column_stack(sides)
    if voice == 'arp':
        cutoff = 1.65 + (5.0+1.3*drift) * np.exp(-t/.038)
        pulse = oscillator(t,note,PULSE,cutoff)
        pluck = oscillator(t,note,SAW,cutoff,.077)
        soft = oscillator(t,note,TRIANGLE,2.5,-.11)
        return (.51*pulse+.30*pluck+.28*soft) * envelope(t,.006,.040,.145)
    # The pulse at the center preserves the 16-bit character. Wide saws carry the sustained notes.
    phase = TAU*hz(note)*t + .36*(1-np.exp(-t/.22))*np.sin(TAU*5.2*t)
    core = .47*np.sin(phase) + .17*np.sin(phase*2) + .13*np.sin(phase*3)
    core += .17*oscillator(t,note-12,TRIANGLE,2.7)
    cutoff = 3.25 + (4.3+1.4*drift)*np.exp(-t/.18)
    shape = envelope(t,.019,min(.139,seconds*.44),1.04)
    sides = []
    for sign in (-1,1):
        double = oscillator(t,note,SAW,cutoff,sign*.147)
        upper = oscillator(t,note,PULSE,cutoff*.78,sign*.054)
        sides.append(np.tanh(1.35*(core+.37*double+.19*upper))*shape)
    return np.column_stack(sides)


def drum_voices(rng, variation):
    t = time(.35)
    phase = TAU*(47.5*t + 2.48*(1-np.exp(-48*t)))
    skin = np.tanh(1.63*np.sin(phase)+.16*np.sin(phase*2))
    beater = texture(rng,t,1200,5260)*np.exp(-t/.011)
    punch = .19*np.sin(TAU*(115*t + 1.12*(1-np.exp(-53*t))))*np.exp(-t/.031)
    kick = (.85*skin+.12*beater+punch)*envelope(t,.0017,.057,.127)
    t = time(.32)
    skin = (.48*np.sin(TAU*((173+variation)*t+1.09*(1-np.exp(-44*t))))
            + .21*np.sin(TAU*((317+variation)*t+1.88*(1-np.exp(-35*t)))))*np.exp(-t/.069)
    wires = texture(rng,t,880,8400)*(.63*np.exp(-t/.047)+.24*np.exp(-t/.132))
    clap = texture(rng,t,2250,11700)
    for moment,gain in ((.009,.23),(.021,.18),(.035,.13)):
        age=np.maximum(0,t-moment)
        wires += clap*gain*envelope(age,.003,.026,.037)
    snare = np.tanh(1.27*(skin+.64*wires))*envelope(t,.0024,.047)
    sounds = {'kick':kick, 'snare':snare}
    for name,length,decay in (('hat',.107,.023),('open',.30,.096)):
        t = time(length)
        shiver = sum(np.sin(TAU*(f+variation*8)*t+p)*g
                     for f,p,g in ((3987,.1,.13),(5191,.2,.17),(7469,1.7,.12),(8897,2.1,.10),(13157,2.8,.07)))
        noise = texture(rng,t,6500,15200)
        sounds[name] = (.39*noise+.84*shiver)*envelope(t,.004,.042,decay)
    t = time(.53)
    metal = sum(np.sin(TAU*f*t)*g*np.exp(-t/d) for f,g,d in
                ((218,.46,.107),(463,.34,.141),(691,.13,.087),(1279,.11,.177),(2963,.08,.048)))
    scuff = texture(rng,t,260,4380)*np.exp(-t/.095)
    sounds['steel'] = np.tanh(1.44*(metal+.35*scuff))*envelope(t,.004,.11)
    t = time(.22)
    servo = np.sin(TAU*(209*t+2.6*(1-np.exp(-13*t)))+.8*np.sin(TAU*496*t))
    glitch = .61*servo+.23*texture(rng,t,960,6250)
    stutter = .28+.72*(.5+.5*np.cos(TAU*38*t))**1.8
    sounds['glitch'] = glitch*stutter*envelope(t,.006,.046,.071)
    t = time(1.35)
    air = texture(rng,t,660,7300)
    current = np.sin(TAU*(74*t+61*t*t)) * (1+.36*np.sin(TAU*29*t))
    sounds['rise'] = (.48*air+.23*current)*envelope(t,1.14,.080)
    return sounds


def put(track, at, signal, gain, pan=0):
    offset = round(at * BEAT * RATE) % LENGTH
    first = min(LENGTH - offset, len(signal))
    for channel, side in enumerate((-1, 1)):
        level = gain * np.sqrt((1 + pan * side) / 2)
        wave = signal if signal.ndim == 1 else signal[:,channel]
        track[offset:offset+first,channel] += level * wave[:first]
        track[:len(signal)-first,channel] += level * wave[first:]


def reflected(track, taps):
    wet = track.copy()
    for delay, gain, swap in taps:
        shifted = track[:,::-1] if swap else track
        wet += gain * np.roll(shifted, round(delay * RATE), axis=0)
    return wet


def station_air(rng):
    t=time(BEAT*32)
    fan=texture(rng,t,74,340)
    air=texture(rng,t,285,1820)
    sweep=.61+.39*np.sin(TAU*np.arange(len(t))/len(t))
    return (.012*fan+.008*air)*sweep*envelope(t,1.24,2.2)


def render():
    rng = np.random.default_rng(21592186)
    kits = [drum_voices(rng, index-1) for index in range(3)]
    percussion, low, pad, arp, lead, pump = [np.zeros((LENGTH,2),dtype=np.float32) for _ in range(6)]
    sidechain = time(.27)
    duck = np.exp(-sidechain/.074)*envelope(sidechain,.003,.025)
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
            kit = kits[(bar+i)%len(kits)]
            put(percussion,at+step,kit['kick'],.61 if i==0 or full else .46)
            put(pump,at+step,duck,.87)
        for step in ((2,) if half else (1,3)):
            kit = kits[(bar+step)%len(kits)]
            snare = .41 if full else .36 if step in (1,2) else .32
            put(percussion,at+step,kit['snare'],snare,-.035)
        for i, step in enumerate((.5,1.5,2.5,3.5) if half else (.25,.52,1.02,1.55,2.03,2.52,3.26,3.55)):
            name = 'open' if step in (.52,2.52) and (full or bar%4==2) else 'hat'
            kit = kits[(bar+i)%len(kits)]
            put(percussion,at+step,kit[name],(.15 if i%2 else .079)*(.65 if half else 1),(-1)**i*.55)
        if bar%2==1:
            put(percussion,at+3.74,kit['steel'],.16,.65)
        if bar%8 in (3,7):
            for i,step in enumerate((2.72,3.18,3.50,3.75)):
                put(percussion,at+step,kits[i%len(kits)]['snare' if i%2 else 'glitch'],.085+i*.029,(-1)**i*.58)
        if bar in (7,23,31,47,55,71,79):
            put(percussion,at+4-len(kit['rise'])/RATE/BEAT,kit['rise'],.18 if bar!=55 else .24,.34)

        rhythm = ((0,.60,0),(.75,.24,0),(1.5,.42,12),(2.25,.44,0),(3,.24,0),(3.5,.30,7))
        if bar%2:
            rhythm = ((0,.44,0),(.63,.28,0),(1.25,.33,7),(2,.55,0),(3.02,.27,12),(3.52,.26,0))
        if half or intro and bar<2 or outro and bar>=76:
            rhythm = ((0,1.45,0),(2.65,.78,0))
        for step,length,interval in rhythm:
            bite = .96 if full else .51 if half else .61+(.13 if step%1 else 0)
            put(low,at+step,bass(root+interval,length,bite),.44 if full else .39)
        if not intro or bar>=2:
            for i,note in enumerate(voicing):
                put(pad,at-.14+i*.018,analog(note,4.52,'pad',i),.103 if full or interlude else .079,(i-1.5)*.39)
        if 4 <= bar < 76 and not half:
            order = (0,1,2,4,0,2,3,1) if bar%2==0 else (0,3,2,1,4,2,1,3)
            for i in range(16 if full or build else 12):
                if i%8==7 and not full:
                    continue
                length = .29 if i%3==0 else .19
                note = pitches[order[i%8]] + (12 if full and i%8==6 else 0)
                put(arp,at+i*.25+(i%2)*.018,analog(note,length,'arp',.85 if full else .40),.10 if full else .067,(-1)**i*.66)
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
            put(lead,at+start,analog(note,length,'lead',1 if full else .35),.29 if full else .22,(-1)**i*.08)
            if full and length>1:
                put(lead,at+start+.035,analog(note-12,length,'lead'),.135,.24)

    music_space = reflected(lead, ((BEAT*.75,.22,True),(BEAT*1.5,.105,False),(BEAT*2.25,.052,True),(.034,.082,True),(.072,.062,False)))
    music_space += reflected(arp, ((BEAT*.75,.255,True),(BEAT*1.5,.11,False),(.043,.06,True)))
    # Cross-channel room reflections are carried through the loop; the drums and sub stay dry.
    music_space += reflected(pad, ((.024,.105,True),(.043,.098,False),(.071,.078,True),(.104,.063,True),(.137,.052,False),
                                   (.181,.044,True),(.229,.030,False),(.281,.025,True)))
    air=station_air(rng)
    for beat in range(0,BARS*4,28):
        put(music_space,beat,air,.56, .42 if beat%8==0 else -.42)
    t = np.arange(LENGTH)/LENGTH
    bed = (.009*np.sin(TAU*round(54*LENGTH/RATE)*t) + .004*np.sin(TAU*round(81*LENGTH/RATE)*t))*(.72+.28*np.cos(TAU*16*t))
    mix = percussion + low*(1-.53*pump) + music_space*(1-.24*pump) + bed[:,None]
    mix -= np.mean(mix,axis=0)
    # Give the MP3 filter bank a smooth boundary. Each tail already wraps onto the next downbeat.
    seam = round(.012 * RATE)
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
                    '-i','pipe:0','-c:a','libmp3lame','-b:a','192k','-write_xing','1','-metadata',
                    'title=NEON DIVE — Ночная частота (современный микс)',str(OUT)],input=pcm,check=True)
    print(f'{OUT.name}: {BARS} bars at {BPM} BPM, {LENGTH / RATE:.3f} seconds')


if __name__ == '__main__':
    main()
