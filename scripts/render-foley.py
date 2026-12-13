"""Rebuild the effects sprite with Python, numpy, scipy and ffmpeg. No samples."""
from pathlib import Path
import json
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

OUT = Path(__file__).resolve().parents[1] / 'src/audio'
SR = 32000
rng = np.random.default_rng(2186)
sprite, index = [], {}
cursor = 0


def start(seconds):
    global t, mix
    t = np.arange(round(seconds * SR)) / SR
    mix = np.zeros_like(t)


def layer(x, at, life, level, attack=.002):
    u = np.maximum(0, t-at)
    mix[:] += x * level * (1-np.exp(-u/attack)) * np.exp(-u/life)


def tone(freq, slide=0, decay=.05):
    return np.sin(2*np.pi*(freq*t - slide*decay*np.exp(-t/decay)))


def air(lo, hi):
    signal = sosfilt(butter(3, [lo, hi], fs=SR, btype='band', output='sos'), rng.normal(size=t.size))
    return signal / signal.std()


def metal(hz, at, gain, life=.055):
    for n, partial in enumerate([1, 1.53, 2.71, 3.96]):
        layer(tone(hz*partial), at, life/(1+.24*n), gain/(1+n))
    layer(air(1700,8000), at, .006, gain*.6, .0005)


def save(key, gap, priority=1, peak=.55):
    global cursor
    mix[:] *= np.clip((t[-1]-t)/.036, 0, 1)
    mix[:] *= peak / max(abs(mix))
    index[key] = [round(cursor/SR, 5), round(len(mix)/SR, 5), gap, priority]
    sprite.extend([mix.copy(), np.zeros(round(.08*SR))])
    cursor += sum(map(len, sprite[-2:]))


start(.51)
for i, at in enumerate([0, .185]):
    layer(air(44,118), at, .051, .47, .009)
    layer(tone(61+i*14, 33), at, .065, 1-i*.27, .008)
    layer(tone(156-i*22), at, .042, .36)
save('pulse-heart', .53, 3)
start(.74)
for lo, hi, gain in [(270,520,.74),(950,1430,.48),(2020,3200,.19)]:
    wind = air(lo, hi)
    layer(wind, .07, .19, gain, .087)
    layer(wind, .24, .16, gain*.36, .12)
save('breath', 1.5)
start(.28)
layer(air(540,3700), 0, .06, .48, .021)
metal(974, .048, .54, .016)
metal(673, .095, .46, .023)
save('harness', .43)
start(.27)
layer(air(680,1430), 0, .091, .4)
layer(tone(471, -244), .004, .09, .43, .021)
metal(361, .134, .72, .021)
save('prosthetic', .53)
for key, hz in [('hull-drop', 763), ('brass-drop', 2240)]:
    start(.75)
    for at, vol in [(.215,1),(.382,.51),(.49,.26),(.56,.13)]:
        metal(hz*rng.uniform(.95,1.05), at, vol, .028 if hz < 1000 else .089)
    save(key,.32)
start(.46)
for hz in (184, 369, 744):
    layer(tone(hz, -hz*.71, .1), .01, .106, 170/hz, .026)
layer(air(1150,4800), 0, .14, .2)
save('tech-surge', .82, 2)
start(1.13)
for hz in [78,84,159,236]:
    layer(tone(hz, 36, .24) * (1+.25*tone(27)), 0, .34, 91/hz, .14)
layer(air(150,600), .08, .31, .26, .12)
save('load-hum',1.8)
start(.55)
layer(air(1400,5300)*np.sign(tone(26,-15)), 0, .115, .49)
layer(tone(113,720,.076), .01, .13, 1)
save('tech-cut',1,3)
# Moving threats
start(.52)
layer(tone(68,97),0,.1,1)
layer(air(66,240), 0,.108,.78)
metal(215, .014, .74)
metal(562, .114, .44)
save('servo-heavy',.48)
start(.34)
metal(520, .005, .69)
layer(air(180,530), 0,.04,.68)
layer(tone(281,488), .04,.068,.62,.03)
save('servo-leg',.31)
start(.34)
layer(air(120,380), 0,.054,.92)
layer(air(840,2800), .056,.084,.3,.012)
save('patrol-boot',.31)
start(.42)
for i in range(5):
    metal(510+rng.random()*620,i*.057,1-i*.125,.011)
save('skitter',.44)
start(.63)
layer((air(158,580)+tone(217,-74,.16))*(1+.69*tone(41,32)),0,.175,1,.072)
save('rotor-pass',.85)
start(.51)
for i in range(7):
    layer(air(415,1320)*tone(201+60*i), .023*i,.067,1)
    layer(tone(348+i*41), .023*i,.044,.58)
save('phase-slip',.61)
start(.43)
layer(air(94,370), 0,.068,.73)
for i in range(9):
    layer(tone(340+rng.random()*410,-288),rng.uniform(.024,.135),.028,.36)
save('wet-step',.36)
# Local installation tails
start(2.45)
for at in [0,.38,.97,1.35]:
    metal(159,at,1,.31)
    layer(air(65,345),at,.23,.47)
layer(air(781,918)*tone(35),.29,.57,.28,.3)
save('rail-joints',8)
start(1.85)
layer(air(140,442)*(1+.53*tone(18,-12,.38)),0,.4,.89,.16)
for at in [.03,.34,.69]:
    metal(614,at,.71)
layer(tone(103,201,.34),0,.37,1,.09)
save('shutter',8)
start(1.97)
for i in range(4):
    metal(172,.39*i,1,.136)
    layer(air(920,2450), .12+.39*i, .093,.23,.032)
    layer(tone(83,146),.39*i,.097,1)
save('chain-drive',8)
start(1.93)
layer(air(106,371),0,.58,.36,.15)
for i in range(25):
    layer(tone(rng.uniform(233,660),-135,.024),rng.uniform(0,1.36),.033,.65)
save('bio-vat',8)
start(1.51)
layer(tone(440,-235,.34),0,.48,.21,.091)
for at in [.04,.08,.23,.5,.56,.63,.95]:
    metal(1130,at,.47,.012)
    layer(air(500,1100),at,.032,.51)
save('disk-seek',8)
start(2.63)
for hz in [43,86,129,174,268]:
    layer(tone(hz,-hz*.35,.46),0,.59,1,.42)
layer(air(128,613),0,.72,.69,.41)
metal(367,1.16,.83,.49)
save('void-wake',9)
# Short squelch and distinct transponder signatures, no speech.
for key, pair in dict(kira=(790,1170), vera=(670,544), mark=(414,622),
                      reef=(590,), lida=(1160,936), enemy=(381,346), scan=(838,)).items():
    start(.36)
    noise = air(520,3300)
    layer(noise,0,.033,.49)
    for i, hz in enumerate(pair):
        layer(tone(hz, 13),.04+i*.075,.042,.85,.005)
    layer(noise,.196,.03,.19)
    if key in ['enemy','scan']:
        layer(air(460,1600)*tone(45),0,.097,.72)
    save('com-'+key,.5,3)

pcm = np.round(np.concatenate(sprite)*32767).astype('<i2')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-',
                '-b:a','112k',str(OUT/'foley.mp3')],input=pcm.tobytes(),check=True)
(OUT/'foley.json').write_text(json.dumps(index,indent=None).replace('], ','],\n')+'\n')
