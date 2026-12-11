"""Offline voices adapted from the original NEON DIVE menu synthesizer. Durations are seconds."""
import numpy as np

RATE = 44100
TAU = np.pi * 2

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


def bass(note, seconds, bite):
    t = time(seconds + .065)
    phase = TAU * hz(note) * t
    # Keep the sub and low mid centered. Only the upper-octave voices spread left and right.
    sub = (1.13*np.sin(phase) - .13*np.sin(phase*3))*envelope(t,.012,.065,.75+.48*seconds)
    cutoff = 2.1 + (4.4 + 3.2*bite)*np.exp(-t/.117)
    pulse = oscillator(t, note, (0,1,.46,0,.26,0,.16), 5.2)
    saw = oscillator(t,note+12,SAW,cutoff)
    center = .60*np.tanh(1.16*saw+.59*pulse)*envelope(t,.005,.056,.39+.32*seconds)
    stereo_env = envelope(t,.013,.046,.16+.31*seconds)
    sides = []
    for sign in (-1,1):
        edge = oscillator(t,note+24,SAW,cutoff,sign*.138)
        voice = np.tanh(1.72*edge) * (.13 + .18*bite) * stereo_env
        sides.append(sub + center + voice)
    return np.column_stack(sides)


def analog(note, seconds, voice, drift=0):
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



def fm(note, seconds, kind, brightness=1):
    t = time(seconds + .08)
    phase = TAU * hz(note) * t
    ratio = {'fm-bass': 2, 'fm-lead': 1, 'bell': 3.5, 'digital': 4}[kind]
    index = (2.8 * brightness * np.exp(-t / .12) + .35)
    mod = np.sin(phase * ratio + .38 * np.sin(phase * 3))
    core = np.sin(phase + index * mod)
    shape = envelope(t, .008, .08, .45 if kind == 'fm-bass' else 1.3)
    if kind == 'fm-bass':
        sub = np.sin(phase) * envelope(t, .012, .08, .9)
        return (.58 * np.tanh(core * 1.4) * shape + .72 * sub)
    stereo = []
    for sign in (-1, 1):
        layer = oscillator(t, note, SAW, 3.6 * brightness, sign * .12)
        stereo.append((.63 * core + .26 * layer) * shape)
    return np.column_stack(stereo)


def voice(kind, note, seconds, brightness):
    if kind in ('fm-bass', 'fm-lead', 'bell', 'digital'):
        return fm(note, seconds, kind, brightness)
    if kind == 'sub':
        t = time(seconds + .06)
        return np.sin(TAU * hz(note) * t) * envelope(t, .012, .06, 1.0)
    if kind in ('bass', 'acid-bass'):
        return bass(note, seconds, brightness * (1.45 if kind == 'acid-bass' else .7))
    if kind not in ('lead', 'pad', 'arp'):
        raise ValueError(f'Unknown instrument {kind}')
    return analog(note, seconds, kind, brightness)
