"""Render six 2.4 s encounter signatures in depth order with the NEON DIVE synth."""
from pathlib import Path
import subprocess
import numpy as np
from audio_engine.instruments import RATE, voice

# timbre, root, attack times, melodic intervals, chord
calls = [
    ('fm-lead', 40, [0,.24,.48,.96], [12,12,19,18], [0,7,10]),
    ('acid-bass', 43, [0,.14,.42,.56,.98], [12,13,12,7,6], [0,6,13]),
    ('fm-bass', 38, [0,.32,.48,.8,1.12], [0,7,12,7,0], [0,7,14]),
    ('bell', 44, [0,.34,.51,.86,1.28], [15,19,14,13,7], [0,3,7]),
    ('digital', 41, [0,.21,.42,.63,.84,1.05], [19,22,26,27,19,15], [0,7,10,14]),
    ('lead', 40, [0,.29,.58,.96,1.22], [24,19,15,14,12], [-5,0,3,7,12])
]
tracks = []
for timbre, root, times, intervals, chord in calls:
    out = np.zeros((round(RATE*2.4), 2))
    def put(at, kind, pitch, length, volume, pan=0):
        v = voice(kind, pitch, length, .86)
        if v.ndim == 1:
            v = v[:,None]
        i = round(at * RATE)
        out[i:i+len(v)] += v * volume * np.array([1-pan,1+pan])
    for n in chord:
        put(.04,'pad',root+n,2.1,.19)
    for i,(at,n) in enumerate(zip(times,intervals)):
        length = .78 if i == len(times)-1 else times[i+1]-at
        put(at,timbre,root+n,length,.44,.17*(-1)**i)
        if i in (0,len(times)-1):
            put(at,'sub',root-12,length+.17,.52)
        put(at+.12,'bell',root+n+12,length,.10,-.3*(-1)**i)
    out = np.tanh(out)
    tracks.append(out * (.74 / np.max(abs(out))))
target = Path(__file__).resolve().parents[1] / 'src/audio/encounters.mp3'
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),'-ac','2',
                '-i','pipe:0','-b:a','128k',str(target)],input=np.concatenate(tracks).astype('<f4').tobytes(),check=True)
