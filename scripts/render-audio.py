"""Render NEON DIVE's original score, ambience and one-shot atlas. Requires NumPy and FFmpeg."""

from pathlib import Path
import json
import subprocess
import numpy as np

OUT = Path(__file__).resolve().parents[1] / "src/audio"
RATE = 32000
TAU = np.pi * 2
BEAT = 60 / 112
rng = np.random.default_rng(832186)


def clock(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def env(t, rise, decay):
    return np.minimum(1, t / max(rise, 1 / RATE)) * np.exp(-t / decay)


def sweep(t, start, end=None):
    if end is None or start == end:
        return TAU * start * t
    k = np.log(end / start) / max(t[-1], 1 / RATE)
    return TAU * start * np.expm1(k * t) / k


def noise(t, low, high):
    bins = np.fft.rfftfreq(len(t), 1 / RATE)
    transition = np.minimum(1, bins / max(low, 1)) ** 4 / np.sqrt(1 + (bins / high) ** 8)
    if low:
        transition *= (bins >= low * .5)
    signal = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) * transition, len(t))
    return signal / max(0.1, np.std(signal))


def tone(seconds, start, end=None, decay=.12, shape='sine', attack=.003):
    t = clock(seconds)
    p = sweep(t, start, end)
    a = env(t, attack, decay)
    if shape == 'metal':
        return a * (np.sin(p) + .36*np.sin(p*1.47) + .23*np.sin(p*2.83)) * .65
    if shape == 'fm':
        return a * np.sin(p + 1.65*np.exp(-t/.09)*np.sin(p*2.007))
    if shape == 'drive':
        return a * np.tanh(.94*np.sin(p) + .32*np.sin(p*2) - .18*np.sin(p*3) + .10*np.sin(p*5))
    return a * np.sin(p)


def grain(seconds, low, high, decay, attack=.002):
    t = clock(seconds)
    return noise(t, low, high) * env(t, attack, decay)


def layer(seconds, *parts):
    signal = np.zeros(len(clock(seconds)))
    for offset, volume, sound in parts:
        pos = round(offset * RATE)
        length = min(len(sound), len(signal) - pos)
        signal[pos:pos+length] += volume * sound[:length]
    return signal


def combine(*parts):
    return layer(max(start + len(sound)/RATE for start, _, sound in parts), *parts)


def clicks(count, interval, frequency, volume=.45):
    return combine(*[(i*interval, volume * .86**i,
                      tone(.12, frequency*.89**i, frequency*.61**i, .032, 'metal'))
                     for i in range(count)])


def endfade(signal, seconds=.015):
    size = min(len(signal)//2, round(seconds*RATE))
    signal[-size:] *= np.linspace(1, 0, size).reshape((-1,) + (1,) * (signal.ndim-1))
    return signal


def encode(name, signal, bitrate):
    OUT.mkdir(parents=True, exist_ok=True)
    count = 1 if signal.ndim == 1 else signal.shape[1]
    pcm = (np.clip(signal, -1, 1)*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(RATE),
                    '-ac',str(count),'-i','pipe:0','-c:a','libmp3lame','-b:a',bitrate,
                    str(OUT / (name+'.mp3'))], input=pcm, check=True)


def render_fx():
    clips = {}

    def add(name, peak, sound, gap=.055, priority=1):
        signal = np.tanh(sound * 1.18)
        signal = endfade(signal) * (peak / max(.05, np.max(np.abs(signal))))
        clips[name] = (signal, gap, priority)

    def report(seconds, thump, grit, metal):
        return combine((0,.74,tone(seconds, thump, thump*.34, seconds*.24,'drive')),
                       (0,grit,grain(seconds, 340, 5800, seconds*.16)),
                       (.006,.2,tone(seconds*.62, metal, metal*.48, .035,'metal')))

    add('gun-shard', .74, report(.16, 168, .59, 970))
    add('gun-grave', .95, combine((0,.89,report(.37, 116,.71,540)),
        (.017,.49,grain(.29, 160, 3700,.081)),(.082,.29,tone(.27, 63, 34,.105,'drive'))))
    add('gun-nerve', .61, combine((0,.76,report(.085,232,.64,1510)),(.043,.21,tone(.056,950,670,.015,'metal'))),.068)
    add('gun-prism', .78, combine((0,.69,tone(.21, 1460, 340, .081, 'fm')),
        (.027,.39,tone(.17,430,1550,.057,'metal')),(.006,.39,grain(.15,1660,9900,.042))))
    add('gun-pulse', .88, combine((0,.8,report(.25,135,.54,880)),
        (.026,.52,tone(.34,326,106,.12,'fm')),(.073,.28,tone(.29,525,297,.083,'metal'))))
    add('gun-parasite', .73, combine((0,.65,tone(.26,477,72,.084,'fm')),
        (.029,.53,grain(.22,450,2550,.083,.012)),(.09,.28,tone(.22,216,79,.09,'metal'))))
    add('gun-collapse', .94, combine((0,.72,tone(.32,53,154,.16,'fm',.012)),
        (.067,.68,tone(.51,144,31,.18,'drive')),(.05,.46,grain(.39,110,3200,.12,.02))))
    add('gun-thermite', .78, combine((0,.66,tone(.18,303,95,.05,'drive')),
        (.014,.55,grain(.31,740,7500,.097)),(.025,.40,tone(.36,678,185,.13,'fm'))))

    add('reload-out', .42, combine((0,.55,grain(.08,1600,7900,.026)),(.034,.65,clicks(2,.062,834))))
    add('reload-in', .46, combine((0,.58,tone(.10,548,370,.041,'metal')),(.065,.6,clicks(2,.049,1250)),
        (.056,.3,grain(.15,1020,6700,.041))))
    add('hit', .55, combine((0,.72,grain(.091,300,4500,.029)),(.003,.54,tone(.12,180,69,.044,'metal'))),.049)
    add('shield', .55, combine((0,.66,tone(.17,745,511,.052,'metal')), (0,.41,grain(.15,2200,8750,.039))))
    add('wall', .35, combine((0,.71,grain(.083,1800,6800,.021)), (.003,.53,tone(.09,856,660,.026,'metal'))),.07)
    add('hurt', .82, combine((0,.64,grain(.24,180,3720,.067)),
        (0,.82,tone(.31,146,42,.101,'drive')),(.067,.31,tone(.20,365,182,.077,'fm'))),.24,2)
    add('destroy', .64, combine((0,.68,report(.25,114,.62,607)),(.072,.52,clicks(4,.054,925)),
        (.07,.32,grain(.34,290,3000,.14))),.09,2)
    add('explosion', .89, combine((0,.85,report(.56,81,.57,250)),(.046,.37,grain(.62,145,1760,.21)),
        (.14,.25,tone(.45,65,35,.18,'drive'))),.15,2)
    add('electric', .52, combine((0,.43,tone(.17,988,257,.07,'fm')),
        (0,.61,grain(.17,1600,10000,.04)),(.049,.49,grain(.13,1150,6600,.05))),.075)
    add('emp', .80, combine((0,.77,tone(.49,645,43,.22,'fm')),
        (.017,.57,grain(.33,410,5900,.13)),(.095,.28,tone(.37,113,62,.13,'drive'))),.16,2)
    add('plasma-ignite', .49, combine((0,.78,grain(.45,520,6750,.12,.025)),
        (.04,.35,tone(.28,287,125,.09,'fm'))),.12)
    add('dash', .50, combine((0,.65,grain(.24,240,4260,.119,.024)),
        (.031,.36,tone(.25,166,506,.10,'fm'))),.2)
    add('step', .30, combine((0,.56,grain(.11,95,1600,.033)),
        (0,.73,tone(.082,113,54,.034)),(.03,.31,grain(.076,900,4500,.022))),.11)
    add('step-metal', .32, combine((0,.61,tone(.14,310,197,.039,'metal')),
        (0,.49,grain(.092,385,4900,.024)),(.035,.38,tone(.14,850,457,.044,'metal'))),.11)
    add('pickup', .44, combine((0,.59,tone(.18,392,455,.067,'fm')),
        (.074,.62,tone(.26,659,664,.095,'sine'))))
    add('implant', .56, combine((0,.40,grain(.14,670,5500,.053)),(.07,.55,tone(.26,294,439,.10,'fm')),
        (.167,.61,tone(.37,587,587,.13,'sine'))),.17)
    add('door', .62, combine((0,.6,report(.20,102,.46,348)),(.11,.47,grain(.48,220,2170,.20,.044)),
        (.16,.35,tone(.39,266,145,.24,'metal')),(.49,.62,report(.17,85,.43,501))),.18)
    add('crate', .45, combine((0,.76,clicks(2,.07,471)),(.042,.6,grain(.21,150,3180,.058)),(.14,.41,tone(.14,420,318,.05,'metal'))))
    add('terminal', .41, combine((0,.7,tone(.11,464,457,.049,'fm')),(.099,.58,tone(.20,696,691,.082))))
    add('trade', .47, combine((0,.4,clicks(2,.046,1030)),(.099,.62,tone(.22,494,660,.09,'fm')),
        (.178,.52,tone(.19,740,740,.078))))
    add('clinic', .52, combine((0,.54,grain(.3,610,4400,.118,.032)),(.05,.46,tone(.42,710,201,.15,'fm')),
        (.32,.48,tone(.22,932,932,.074)),(.46,.51,tone(.25,698,698,.087))),.20)
    add('threat', .59, combine((0,.66,tone(.30,314,418,.16,'drive',.011)),
        (.30,.64,tone(.38,394,528,.19,'drive',.010))),.32,2)
    add('alarm', .56, combine((0,.71,tone(.42,445,278,.19,'fm',.025)),
        (.36,.61,tone(.46,413,255,.22,'fm',.025))),.70,2)
    add('reinforce', .58, combine((0,.7,report(.18,91,.38,260)),(.095,.53,clicks(3,.074,422)),
        (.11,.47,tone(.37,76,45,.154,'drive'))),.21,2)
    add('hostile', .53, report(.17,154,.45,632),.083)
    add('warden-entry', .73, combine((0,.65,tone(.89,50,73,.49,'drive',.040)),
        (.13,.56,tone(.85,236,136,.31,'metal',.030)),(.47,.42,grain(.52,230,2720,.19))),.55,3)
    add('warden-charge', .66, combine((0,.79,tone(.51,103,449,.40,'fm',.063)),
        (.17,.37,grain(.33,930,5400,.16,.054))),.31,3)
    add('warden-fan', .87, combine((0,.80,report(.35,111,.54,497)),
        (.052,.70,report(.39,91,.43,386)),(.116,.47,report(.33,81,.53,342))),.24,3)
    add('warden-laser', .81, combine((0,.79,tone(.43,1267,146,.24,'fm')),
        (.007,.64,grain(.43,390,5960,.158)),(.06,.48,tone(.53,92,55,.23,'drive'))),.31,3)
    add('warden-drones', .71, combine((0,.63,clicks(3,.08,367)),(.108,.68,tone(.48,90,231,.24,'drive',.034)),
        (.325,.41,tone(.35,560,780,.14,'metal'))),.31,3)
    add('warden-phase', .88, combine((0,.8,tone(.78,49,102,.46,'drive',.031)),
        (.14,.44,tone(.72,574,201,.29,'fm')),(.41,.7,report(.44,98,.71,339))),.45,3)
    add('warden-break', .95, combine((0,.83,report(.71,73,.67,410)),(.115,.63,report(.63,54,.53,278)),
        (.23,.49,tone(.89,229,32,.39,'fm')),(.46,.38,clicks(4,.083,495))),.65,3)
    add('train', .58, combine((0,.62,grain(1.7,70,2300,.67,.3)),(.18,.42,tone(1.44,91,56,.74,'drive',.13)),
        (.32,.6,clicks(6,.168,213,.38)),(.48,.35,tone(.91,753,372,.47,'metal',.11))),.85,2)
    add('ui', .29, combine((0,.52,tone(.051,547,729,.023,'fm')), (.014,.31,grain(.045,1150,4800,.019))),.05)
    add('ui-back', .29, combine((0,.48,tone(.075,535,336,.026,'fm')), (.017,.29,tone(.046,278,213,.020))),.05)

    add('gun-mono', .78, combine((0,.63,grain(.22,850,5900,.075,.014)),(.026,.62,tone(.23,850,227,.083,'fm'))))
    add('gun-hornet', .63, combine((0,.76,report(.10,289,.50,1970)),(.024,.23,tone(.11,890,1360,.04,'fm'))),.07)
    add('gun-rift', .91, combine((0,.76,report(.42,95,.56,622)),(.035,.46,tone(.41,669,86,.148,'fm'))))
    add('gun-corrosion', .69, combine((0,.55,grain(.32,320,4600,.14,.012)),(.028,.56,tone(.29,366,104,.09,'fm'))))
    add('gun-boomer', .73, combine((0,.61,tone(.24,1070,346,.11,'metal')), (.057,.45,tone(.28,287,578,.12,'fm'))))
    add('butcher', .82, combine((0,.73,tone(.79,63,113,.38,'drive',.13)),(.12,.52,grain(.74,500,3290,.29,.12)),
        (.33,.49,report(.46,93,.42,590))),.49,3)
    add('butcher-sweep', .85, combine((0,.81,report(.38,105,.51,640)),(.02,.7,grain(.45,300,4500,.23,.041))),.21,3)
    add('butcher-tech', .84, combine((0,.69,tone(.54,468,120,.27,'fm')),(.17,.71,report(.45,91,.58,313))),.33,3)
    add('slum-clash', .62, combine((0,.54,grain(.19,530,5300,.07)),(.021,.68,tone(.21,351,187,.067,'metal'))),.08)
    add('gun-forge', .86, combine((0,.93,report(.34,115,.46,780)),(.03,.72,grain(.56,680,5100,.21,.03))),.15,3)
    add('gun-rail', 1.0, combine((0,.93,report(.47,172,.72,1100)),(.008,.58,tone(.27,1380,230,.12,'square')),(.07,.62,report(.60,56,.56,323))),.18,3)
    add('gun-cyclone', .61, combine((0,.87,report(.18,119,.30,940)),(.047,.6,tone(.14,451,295,.04,'metal'))),.058,2)
    add('gun-magnetar', .73, combine((0,.72,tone(.36,260,86,.19,'fm')),(.03,.82,report(.32,182,.41,866))),.13,3)
    add('gun-cutter', .36, combine((0,.77,tone(.18,147,168,.065,'fm')), (.01,.44,grain(.13,1150,4800,.055))),.13,2)
    add('gun-overloader', .82, combine((0,.73,report(.31,77,.53,810)),(.02,.77,tone(.33,377,159,.13,'square'))),.14,3)
    add('mill-weld', .67, combine((0,.83,grain(.43,950,4800,.20,.02)),(.03,.51,tone(.27,389,192,.1,'fm'))),.24)
    add('mill-press', .87, combine((0,.89,report(.44,56,.73,315)),(.011,.64,tone(.21,167,105,.085,'metal'))),.24,2)
    add('mill-repair', .54, combine((0,.67,tone(.21,349,390,.07,'fm')),(.11,.65,tone(.2,580,690,.08,'sine'))),.23)
    add('mill-servos', .63, combine((0,.71,grain(.23,310,3500,.13)),(.12,.67,tone(.19,482,192,.07,'metal'))),.19)
    add('mill-magnet', .68, combine((0,.75,tone(.38,91,208,.19,'fm')),(.16,.52,tone(.28,452,75,.08,'square'))),.29,2)
    add('mill-laser', .82, combine((0,.74,tone(.31,1420,200,.12,'fm')), (.041,.66,report(.44,77,.55,545))),.22,2)
    add('mill-crush', .70, combine((0,.55,grain(.30,220,2350,.12)),(.038,.69,report(.31,87,.48,615))),.18,2)
    add('mill-cast', .60, combine((0,.68,tone(.38,238,357,.11,'metal')), (.16,.64,grain(.24,420,4800,.12))),.21)
    add('mill-alarm', .57, combine((0,.78,tone(.21,364,380,.12,'triangle')), (.25,.70,tone(.23,468,457,.13,'triangle'))),.58,2)
    add('mill-steam', .58, grain(.69,430,4800,.28,.05),.38)
    add('mill-grid', .65, combine((0,.6,tone(.41,133,106,.17,'fm')), (.03,.84,grain(.37,1500,5900,.16))),.26)
    add('mill-explode', .91, combine((0,.96,report(.55,72,.72,402)), (.08,.73,grain(.48,320,5300,.22))),.22,3)
    add('architect-entry', .89, combine((0,.68,tone(.83,46,74,.45,'fm')), (.16,.83,report(.7,69,.65,478)), (.36,.68,tone(.61,249,75,.29,'metal'))),.45,3)
    add('architect-wind', .62, combine((0,.75,tone(.68,88,269,.35,'fm')), (.17,.55,grain(.53,350,2300,.25))),.51,2)
    add('architect-ray', .91, combine((0,.86,report(.55,79,.62,903)), (.03,.73,tone(.5,1036,187,.23,'fm'))),.28,3)
    add('architect-slam', .92, combine((0,.89,report(.64,52,.73,323)), (.15,.58,report(.38,103,.5,632))),.30,3)
    add('architect-build', .81, combine((0,.70,tone(.56,254,508,.26,'metal')), (.11,.70,grain(.37,603,4700,.17)), (.38,.6,tone(.3,629,106,.14,'square'))),.36,3)
    add('architect-surge', .90, combine((0,.64,tone(.69,315,833,.33,'fm')), (.145,.85,report(.66,63,.68,454)), (.37,.66,grain(.38,631,5400,.17))),.47,3)
    add('architect-break', .99, combine((0,.95,report(.73,48,.75,570)), (.17,.83,grain(.82,420,5050,.35)), (.37,.81,report(.65,60,.66,361)), (.73,.62,tone(.72,734,63,.28,'metal'))),.64,3)
    add('gun-symbiont', .69, combine((0,.76,report(.16,177,.48,790)),(.018,.58,tone(.27,362,97,.11,'fm'))),.12)
    add('gun-spore', .66, combine((0,.77,grain(.29,710,4200,.11)),(.04,.77,tone(.30,477,110,.14,'metal'))),.17)
    add('gun-acid', .76, combine((0,.73,report(.24,159,.29,702)),(.033,.73,grain(.39,534,6200,.13))),.17)
    add('gun-neuro', .62, combine((0,.79,tone(.17,1370,270,.062,'fm')), (.014,.42,grain(.13,1700,6900,.067))),.16)
    add('gun-bone', .94, combine((0,.87,report(.34,73,.57,364)),(.025,.75,grain(.27,233,2510,.097,.016))),.20,3)
    add('gun-hydra', .76, combine((0,.65,tone(.30,560,224,.13,'fm')), (.046,.71,report(.23,128,.48,1017))),.17,2)
    add('rot-clean', .58, combine((0,.70,clicks(3,.09,527)),(.13,.74,tone(.54,770,265,.19,'fm'))),.25)
    add('rot-glass', .72, combine((0,.78,grain(.30,1300,10600,.095)),(.052,.51,report(.22,198,.35,890))),.20)
    add('rot-break', .65, combine((0,.88,grain(.36,200,3300,.16)),(.035,.67,tone(.25,143,78,.10,'drive'))),.22)
    add('rot-tell', .51, combine((0,.73,tone(.23,433,540,.10,'triangle')), (.18,.61,tone(.32,635,370,.12,'fm'))),.42,2)
    add('rot-acid', .55, combine((0,.65,grain(.34,1180,7200,.19,.04)),(.09,.65,tone(.28,290,92,.10,'fm'))),.30)
    add('rot-growth', .68, combine((0,.82,report(.27,69,.47,510)),(.12,.62,tone(.49,299,112,.24,'fm'))),.28)
    add('rot-spores', .63, combine((0,.84,grain(.61,550,6200,.24,.055)),(.06,.72,tone(.39,127,82,.16,'fm'))),.32)
    add('rot-hatch', .64, combine((0,.57,grain(.18,310,2410,.11)),(.06,.76,clicks(4,.07,408)),(.12,.62,tone(.26,442,207,.1,'metal'))),.37)
    add('rot-spit', .66, combine((0,.61,tone(.28,191,90,.085,'fm')), (.024,.78,grain(.23,600,4510,.09))),.19)
    add('rot-diver', .65, combine((0,.74,tone(.26,147,72,.12,'fm')),(.07,.62,grain(.32,320,1450,.13,.025))),.20)
    add('rot-claw', .71, combine((0,.80,grain(.24,650,4280,.08,.008)),(.014,.57,report(.22,101,.44,561))),.18)
    add('rot-leech', .57, combine((0,.67,clicks(4,.055,786)),(.03,.66,tone(.26,659,127,.10,'metal'))),.23)
    add('rot-mend', .63, combine((0,.77,tone(.36,218,347,.21,'fm')), (.10,.51,grain(.23,470,2350,.13))),.32)
    add('rot-chimera', .73, combine((0,.81,report(.42,85,.64,493)),(.06,.70,tone(.36,172,78,.16,'fm'))),.30)
    add('matriarch-entry', .89, combine((0,.87,tone(.90,68,31,.38,'fm')), (.22,.64,grain(.63,270,3520,.28,.08))),.54,3)
    add('matriarch-wind', .62, combine((0,.75,tone(.72,92,341,.31,'fm')), (.13,.56,tone(.43,165,146,.18,'drive'))),.51,2)
    add('matriarch-tentacles', .86, combine((0,.84,report(.60,56,.68,410)), (.06,.62,grain(.44,220,7000,.23))),.28,3)
    add('matriarch-acid', .80, combine((0,.76,report(.33,111,.51,861)), (.07,.74,grain(.54,560,8300,.21,.03))),.35,3)
    add('matriarch-brood', .79, combine((0,.78,tone(.47,126,262,.22,'fm')), (.17,.74,clicks(5,.091,600))),.38,3)
    add('matriarch-phase', .92, combine((0,.90,tone(.71,331,59,.25,'fm')), (.14,.74,report(.70,66,.57,559))),.52,3)
    add('matriarch-break', .97, combine((0,.94,report(.76,60,.75,455)), (.18,.82,grain(.87,280,6300,.37)), (.40,.80,tone(.85,163,40,.35,'drive'))),.62,3)
    def signal(seconds, start, end, shape):
        return combine((0,.78,tone(seconds,start,end,seconds*.38,shape,.013)),
                       (.012,.56,grain(seconds*.72,415,6300,seconds*.23)),
                       (.061,.25,clicks(3,seconds*.14,start+225)))
    add('gun-phaser', 0.69, signal(0.24, 743, 259, 'fm'), 0.13, 2)
    add('gun-zero', 0.67, signal(0.22, 308, 148, 'square'), 0.14, 2)
    add('gun-recursion', 0.75, signal(0.26, 520, 1014, 'fm'), 0.15, 2)
    add('gun-glitchGun', 0.74, signal(0.28, 1158, 194, 'metal'), 0.14, 2)
    add('gun-horizon', 0.87, signal(0.56, 87, 27, 'drive'), 0.21, 3)
    add('gun-echoGun', 0.69, signal(0.3, 424, 183, 'triangle'), 0.13, 2)
    add('gun-disintegrator', 0.89, signal(0.46, 1490, 136, 'fm'), 0.21, 3)
    add('gun-protocol', 0.77, signal(0.31, 553, 312, 'metal'), 0.15, 2)
    add('data-capture', 0.56, signal(0.44, 437, 824, 'triangle'), 0.27, 2)
    add('data-warning', 0.59, signal(0.39, 584, 381, 'triangle'), 0.45, 2)
    add('data-laser', 0.77, signal(0.36, 728, 164, 'fm'), 0.22, 3)
    add('data-field', 0.64, signal(0.42, 122, 208, 'square'), 0.25, 2)
    add('data-barrier', 0.64, signal(0.28, 294, 713, 'metal'), 0.24, 2)
    add('data-relay', 0.55, signal(0.47, 180, 472, 'fm'), 0.31, 1)
    add('data-projection', 0.59, signal(0.38, 653, 242, 'fm'), 0.31, 1)
    add('data-shot', 0.61, signal(0.19, 267, 125, 'drive'), 0.12, 1)
    add('data-ghost', 0.64, signal(0.33, 917, 307, 'fm'), 0.21, 2)
    add('data-phantom', 0.68, signal(0.28, 181, 64, 'drive'), 0.2, 2)
    add('data-guard', 0.72, signal(0.28, 124, 58, 'metal'), 0.23, 2)
    add('data-virus', 0.64, signal(0.35, 565, 806, 'square'), 0.25, 2)
    add('data-jam', 0.71, signal(0.42, 393, 141, 'fm'), 0.3, 2)
    add('data-gravity', 0.78, signal(0.51, 107, 39, 'drive'), 0.34, 2)
    add('data-avatar', 0.76, signal(0.42, 785, 113, 'metal'), 0.25, 2)
    add('data-voice', 0.65, signal(0.41, 294, 553, 'fm'), 0.27, 2)
    add('chorus-entry', 0.87, signal(0.92, 177, 49, 'fm'), 0.56, 3)
    add('chorus-beam', 0.9, signal(0.62, 1170, 114, 'fm'), 0.29, 3)
    add('chorus-merge', 0.88, signal(0.69, 403, 59, 'metal'), 0.36, 3)
    add('chorus-copy', 0.76, signal(0.54, 329, 658, 'triangle'), 0.32, 3)
    add('chorus-pulse', 0.89, signal(0.61, 92, 42, 'drive'), 0.37, 3)
    add('chorus-phase', 0.93, signal(0.76, 303, 85, 'fm'), 0.54, 3)
    add('chorus-wind', 0.66, signal(0.68, 88, 341, 'fm'), 0.48, 2)
    add('chorus-break', 0.97, signal(1.05, 570, 38, 'metal'), 0.66, 3)
    final_cues = [
        ('gun-omega', .36, 293, 48, 'drive', .16), ('gun-boundary', .42, 1020, 187, 'fm', .18),
        ('gun-paradoxGun', .28, 414, 294, 'metal', .13), ('gun-chronos', .28, 587, 349, 'sine', .12),
        ('gun-antimatter', .48, 146, 34, 'drive', .22), ('gun-absolute', .60, 1844, 277, 'fm', .18),
        ('gun-zeroPoint', .35, 223, 123, 'metal', .15),
        ('zero-entry', .95, 220, 41, 'metal', .54), ('zero-warning', .26, 507, 476, 'sine', .63),
        ('zero-stable', .62, 242, 680, 'fm', .40), ('zero-guard', .30, 302, 81, 'metal', .20),
        ('zero-fragment', .32, 1277, 372, 'fm', .19), ('zero-gravity', .65, 103, 37, 'drive', .36),
        ('zero-reflection', .31, 611, 334, 'metal', .21), ('zero-clock', .28, 932, 617, 'sine', .22),
        ('zero-rift', .43, 819, 93, 'fm', .23), ('zero-executor', .38, 243, 80, 'drive', .24),
        ('zero-seraph', .47, 1341, 352, 'fm', .25), ('zero-segment', .42, 494, 148, 'metal', .24),
        ('zero-wind', .67, 151, 632, 'fm', .47), ('zero-ray', .58, 1581, 121, 'fm', .31),
        ('zero-volley', .62, 650, 73, 'drive', .31), ('zero-storm', .91, 325, 30, 'metal', .63),
        ('zero-transition', .95, 608, 76, 'metal', .58), ('zero-break', 1.21, 898, 28, 'drive', .95),
        ('zero-return', 1.26, 330, 660, 'sine', .88)
    ]
    for name, duration, start, end, shape, gap in final_cues:
        major = name in ('gun-omega', 'gun-antimatter', 'gun-absolute', 'zero-transition', 'zero-break', 'zero-storm', 'zero-entry')
        add(name, .89 if major else .68, signal(duration, start, end, shape), gap, 3 if major else 2)

    # Add a second, short layer to every existing weapon cue. Each report retains
    # its original transient and tail, with a mechanism-specific acoustic detail.
    ballistic = {'shard','grave','nerve','hornet','cyclone'}
    living = {'parasite','corrosion','symbiont','spore','acid','neuro','hydra'}
    massive = {'collapse','rift','forge','rail','horizon','omega','antimatter','absolute','overloader'}
    physical = {'mono','bone','boomer'}
    for i, (name, (wave, gap, priority)) in enumerate((name, spec) for name, spec in list(clips.items()) if name.startswith('gun-')):
        gun = name[4:]
        seconds = len(wave) / RATE
        peak = np.max(np.abs(wave))
        if gun in ballistic:
            detail = clicks(2 if gun in {'grave','cyclone'} else 1, .027, 460 + i * 18)
            mixed = layer(seconds, (0,.87,wave), (.012,.20,detail))
        elif gun in living:
            detail = grain(.10, 320 + i * 12, 2490 + i * 35, .033, .007)
            mixed = layer(seconds, (0,.87,wave), (.019,.14,detail))
        elif gun in massive:
            detail = tone(.24, 108 + i * 2.4, 33 + i, .085, 'drive')
            mixed = layer(seconds, (0,.81,wave), (.025,.25,detail))
        elif gun in physical:
            detail = grain(.14, 640, 7400 + i * 45, .05, .013)
            mixed = layer(seconds, (0,.86,wave), (.008,.18,detail))
        else:
            detail = tone(.16, 660 + 47*i, 1100 - 20*i, .048, 'fm')
            mixed = layer(seconds, (0,.80,wave), (.011,.17,detail))
        add(name, peak, mixed, gap, priority)
    for name, f, grit, kind in [
        ('reload-pump',530,2800,'metal'),('reload-cell',790,5600,'fm'),('reload-chamber',350,2150,'metal'),
        ('reload-spool',960,4500,'metal'),('reload-organic',290,2080,'fm'),('reload-phase',1170,6800,'fm'),
        ('reload-seat',680,7800,'metal'),('hit-chassis',430,5400,'metal'),('hit-flesh',138,2450,'drive'),
        ('hit-phase',890,8900,'fm'),('armor-chip',990,9400,'metal'),('drone-fall',360,3800,'fm'),
        ('organic-collapse',96,1940,'drive'),('signal-collapse',770,5950,'fm'),
        ('step-wet',102,2350,'sine'),('step-grate',285,3700,'metal'),('step-fracture',224,4700,'fm'),
        ('relay-online',554,3700,'fm'),('seals',282,2480,'metal')
    ]:
        step = name.startswith('step')
        attack = .003 + (.004 if kind == 'fm' else 0)
        wave = combine((0,.63,tone(.14 if step else .28, f, f*.46, .061, kind, attack)),
                       (.006,.32,grain(.16,130,grit,.052)),
                       (.040,.31,clicks(1 if step else 2,.055,f*.82)))
        add(name, .27 if step else .49, wave, .10 if step else .10, 1 if step else 2)
    for name, f, noise_hi, seconds in [
        ('metro-vent',76,960,1.05),('metro-contact',540,3900,.45),('slum-steam',113,3600,.93),
        ('slum-distant',95,1960,.48),('iron-weld',628,7900,.68),('iron-press',63,1600,.77),
        ('rot-fluid',116,1580,1.18),('rot-breath',166,2720,1.33),('data-cooling',230,2380,.88),
        ('data-carrier',415,6250,.82),('zero-interval',180,4100,1.25),('zero-drift',91,1480,1.55)
    ]:
        wave = combine((0,.64,grain(seconds,80,noise_hi,seconds*.32,.06)),
                       (.035,.44,tone(seconds*.82,f,f*.55,seconds*.38,'fm',.045)),
                       (.14,.21,clicks(2,.062,f*1.6)))
        add(name,.40,wave,.38,1)
    for name, notes in {
        'metro': [42,49,61], 'slums': [46,53,60], 'iron':[37,44,61],
        'rot':[40,48,55], 'data':[44,51,63], 'zero':[38,50,67], 'extract':[45,52,61,64]
    }.items():
        wave = combine(*[(i*.14,.83-i*.12,tone(1.34,midi(note),midi(note)*.998,.58,'fm',.035))
                         for i,note in enumerate(notes)], (0,.38,tone(.80,112,54,.36,'drive',.02)))
        add('score-'+name, .68, wave, 2, 4)

    add('sniper-lock', .53, combine((0, .56, tone(.18, 690, 1180, .099, 'fm')),
        (.13, .52, tone(.20, 1180, 1840, .09, 'sine'))), .28, 4)
    add('ray-lock', .49, combine((0, .53, tone(.40, 128, 760, .29, 'fm', .03)),
        (.085, .34, clicks(2, .125, 1130)), (.16, .27, grain(.27, 1540, 4300, .11))), .22, 4)
    add('sniper-shot', .78, combine((0, .78, report(.23, 214, .42, 1360)),
        (.022, .40, tone(.32, 2940, 178, .11, 'fm'))), .16, 5)
    add('runner-discharge', .68, combine((0, .6, tone(.29, 940, 169, .115, 'drive')),
        (.026, .43, grain(.24, 1080, 8500, .08)), (.080, .27, clicks(3, .035, 1800))), .15, 5)
    add('enemy-carbine', .56, combine((0, .86, report(.13, 174, .52, 750)),
        (.054, .39, clicks(2, .028, 750))), .08, 2)
    add('enemy-shotgun', .73, combine((0, .79, report(.31, 134, .72, 540)),
        (.033, .52, grain(.30, 190, 4500, .095)), (.17, .32, clicks(1, .02, 470))), .12, 3)
    add('enemy-cannon', .75, combine((0, .79, report(.41, 98, .58, 510)),
        (.025, .49, tone(.41, 122, 42, .15, 'drive')), (.09, .27, clicks(2, .045, 330))), .14, 3)
    add('enemy-turret', .60, combine((0, .62, report(.095, 228, .42, 2190)),
        (.02, .44, tone(.11, 1980, 967, .043, 'metal'))), .075, 2)
    add('enemy-lunge', .55, combine((0, .62, grain(.22, 440, 4820, .08, .036)),
        (.08, .49, tone(.15, 425, 218, .063, 'metal'))), .14, 2)
    add('enemy-rotor', .52, combine((0, .58, tone(.32, 110, 233, .15, 'drive', .026)),
        (.031, .45, grain(.23, 670, 3320, .084, .021))), .18, 2)
    add('swap-weapon', .42, combine((0, .42, grain(.16, 290, 4300, .039)),
        (.022, .54, tone(.09, 840, 390, .025, 'metal')), (.064, .48, clicks(1, .026, 546))), .10, 2)

    gutter = np.zeros(round(RATE * .076))
    bank = [gutter]
    index = {}
    cursor = len(gutter)
    for name, (signal, gap, priority) in clips.items():
        index[name] = [round(cursor / RATE, 6), round(len(signal) / RATE, 6), gap, priority]
        bank.extend([signal, gutter])
        cursor += len(signal) + len(gutter)
    encode('effects', np.concatenate(bank), '112k')
    (OUT / 'cues.json').write_text('{\n' + ',\n'.join('  '+json.dumps(k)+': '+json.dumps(v) for k,v in index.items())+'\n}\n')


def place(mix, seconds, signal, level, pan=0, taps=()):
    left = np.sqrt((1 - pan) / 2)
    right = np.sqrt((1 + pan) / 2)
    stereo = signal[:, None] * np.array([left, right]) * level
    for wait, gain, sound in [(0,1,stereo), *((delay,vol,stereo[:,::-1]) for delay,vol in taps)]:
        start = round((seconds + wait) * RATE) % len(mix)
        first = min(len(mix)-start, len(sound))
        mix[start:start+first] += sound[:first] * gain
        mix[:len(sound)-first] += sound[first:] * gain


def midi(note):
    return 440 * 2**((note-69)/12)


def pad(note, seconds, motion):
    t=clock(seconds)
    f=midi(note)
    p=TAU*f*t
    weight = np.sin(np.pi * np.minimum(1, t/seconds))**.81
    lfo = (0.62+0.38*np.sin(TAU*(.19+motion*.057)*t + motion*1.2))
    voice = .42*np.sin(p)+.22*np.sin(p*1.004)+.17*np.sin(p*.997) + lfo*(.19*np.sin(p*2)+.087*np.sin(p*3)+.03*np.sin(p*5))
    return voice*weight*(.90+.10*np.sin(TAU*.71*t+motion))


def bass(note, beats, rasp):
    t=clock(beats*BEAT)
    p=TAU*midi(note)*t
    sweep_cut = np.exp(-t/.17)
    harmonics = .63*np.sin(p) + .34*np.sin(2*p) + sweep_cut*(.3*np.sin(3*p)+.16*np.sin(4*p)+.089*np.sin(6*p))
    cutoff=env(t,.007,BEAT*beats*.72) * np.minimum(1,(t[-1]-t)/.036)
    return np.tanh(harmonics*(1+rasp)+.12*np.sin(p*.501))*cutoff


def ambience(name):
    duration = 12.0
    t=clock(duration)
    a = np.zeros((len(t),2))
    hum = (.70+.21*np.sin(TAU*t/6)+.09*np.cos(TAU*t/3))
    fan = (.022 * noise(t,45,590)+.009*np.sin(TAU*48*t)+.006*np.sin(TAU*96*t))*hum
    bars = (.008+.008*np.cos(TAU*t/3+.9))*np.sin(TAU*74*t)
    a += .64*fan[:,None] + bars[:,None]
    a += .008*np.column_stack((noise(t,220,3600), noise(t,170,2900)))
    drip=lambda f: combine((0,.64,tone(.21,f,690,.045,'sine')), (.033,.15,grain(.18,730,2700,.06)))
    relay=lambda : combine((0,.59,clicks(3,.11,436)), (.048,.55,grain(.3,650,2200,.15)))
    steel=lambda : combine((0,.58,grain(.69,270,2400,.24,.093)),(.02,.39,tone(.56,276,88,.19,'metal',.08)))
    if name=='safe':
        place(a,2.1,relay(),.17,-.37,[(.17,.23)])
        place(a,6.8,drip(863),.13,.53,[(.32,.37)])
        place(a,9.3,clicks(4,.15,495),.12,-.49)
    elif name=='tunnel':
        for s,f,p in [(1.07,990,.45),(2.38,813,.52),(5.13,765,-.62),(7.7,1072,-.55),(11.45,918,.30)]:
            place(a,s,drip(f),.22,p,[(.23,.42),(.54,.18)])
        place(a,3.8,steel(),.21,-.57,[(.19,.25)])
        place(a,8.9,grain(.86,160,5110,.24,.035),.095,.57)
    elif name=='platform':
        rail = grain(5.2,70,837,1.52,1.1) + .32*tone(5.2,68,43,2.4,'drive',1.2)
        place(a,6.1,rail,.28,.34,[(.35,.20)])
        place(a,8.4,steel(),.24,-.35,[(.29,.34)])
        place(a,2.9,relay(),.18,.40,[(.31,.27)])
    elif name=='foundry':
        rotor = (np.sin(TAU*62*t) + .36*np.sin(TAU*124*t)) * (.018 + .012*np.sin(TAU*t/2))
        a += rotor[:,None]
        for index, moment in enumerate([.85, 3.48, 6.26, 9.17]):
            side = -.49 if index%2 else .48
            place(a,moment,tone(.75,60,45,.28,'drive',.037),.15,side,[(.19,.24),(.48,.13)])
            place(a,moment+.28,grain(.91,310,3800,.36,.15),.13,-side)
        place(a,11.1,steel(),.16,-.36,[(.33,.22)])
    else:
        place(a,1.3,steel(),.27,-.41,[(.33,.24)])
        for s in [3.8,4.7,9.1]:
            place(a,s,tone(.66,460,395,.23,'fm',.045),.16,.52,[(.31,.19)])
        place(a,6.4,grain(1.8,130,3270,.57,.11),.14,-.38)
    return a


def render_music():
    # Common harmonic clock, with four complete arrangements taking over at the same phase.
    chords=[(40,[52,55,59,66]),(36,[48,52,55,59]),(43,[55,58,62,69]),(38,[50,53,57,64]),
            (40,[52,55,59,67]),(36,[48,52,55,62]),(35,[47,50,54,60]),(38,[50,53,57,64])]
    motifs={0:[(.75,71),(2.5,67)],1:[(1.5,64),(3.25,67)],2:[(.5,70),(2.5,69)],
            3:[(1.25,64)],4:[(.75,71),(2.5,74)],5:[(1.5,67),(3.25,64)],
            6:[(.5,66),(2.5,62)],7:[(1.25,65),(3.0,64)]}
    kick=combine((0,.77,tone(.30,115,41,.108)),(0,.35,tone(.11,246,74,.029,'drive')),
        (0,.18,grain(.072,430,4600,.016)))
    snare=combine((0,.56,grain(.25,840,6770,.077)),(.011,.22,tone(.20,276,121,.064,'metal')),
        (.046,.18,grain(.23,310,3370,.081)))
    hat=grain(.09,3700,13400,.028)
    ride=grain(.22,3100,14300,.095,.006)
    for state in ['menu','explore','combat','boss']:
        mix=np.zeros((round(16*4*BEAT*RATE),2))
        for bar in range(16):
            root,notes=chords[bar//2]
            at=bar*4*BEAT
            if bar%2==0:
                for voice,note in enumerate(notes):
                    if state=='boss' and voice==2 and bar in [4,12,14]:
                        note-=1
                    span=(8.25+voice*.24) * BEAT
                    place(mix,at-.39*BEAT+voice*.047,pad(note,span,voice),
                        (.076 if state=='explore' else .069 if state=='menu' else .048), (voice-1.5)*.37,
                        [(.8*BEAT,.18),(1.6*BEAT,.08)])
            if state in ['menu','explore']:
                low_pattern= [(0,0,1.82), (2.5,12,.91)] if state=='menu' else [(0,0,2.5)]
            elif state=='boss':
                low_pattern=[(0,0,.68),(.75,0,.44),(1.5,12,.41),(2,0,.61),(2.75,0,.34),(3.25,7,.64)]
                if bar%4==3:
                    low_pattern[-1]=(3.25,13,.64)
            else:
                low_pattern=[(0,0,.45),(.75,12,.45),(1.5,0,.77),(2.5,0,.45),(3.25,7,.48)]
            for step,semitones,duration in low_pattern:
                place(mix,at+step*BEAT,bass(root-12+semitones,duration,.65 if state=='boss' else .17),
                      {'menu':.18,'explore':.10,'combat':.25,'boss':.28}[state])
            if state in ['combat','boss']:
                beats=([0,1.5,2.25,3.25] if bar%2==0 else [0,1.75,2.5,3.5]) if state=='boss' else [0,1.5,2,3.25]
                for beat in beats:
                    place(mix,at+beat*BEAT,kick,.47 if state=='boss' else .40)
                for beat in [1,3]:
                    place(mix,at+beat*BEAT,snare,.31,(-1+beat)*.075,[(.16,.21)])
                for step in np.arange(.5,4,.5):
                    place(mix,at+step*BEAT,ride if step==2.5 else hat,.079 if step%1 else .043,
                          .34 if step%1 else -.25)
                for beat in [.25,2.75]:
                    seq= notes[1] + (12 if beat>2 else 0)
                    place(mix,at+beat*BEAT,tone(.31,midi(seq),decay=.097,shape='fm'),.089,-.48,
                          [(.75*BEAT,.31),(1.50*BEAT,.15)])
            elif bar%2==0:
                for beat in [0,2.75]:
                    place(mix,at+beat*BEAT,kick,.09 if state=='explore' else .15)
                if state=='menu':
                    place(mix,at+3*BEAT,snare,.105,-.2,[(.22,.19)])
            when = bar%2==0 if state in ['menu','explore','boss'] else bar%2==1
            if when:
                for beat,note in motifs[bar//2]:
                    if state=='boss':
                        note-=12
                    if state=='explore' and beat>2:
                        continue
                    melody=tone(.91 if state in ['menu','explore'] else .50,midi(note),decay=.262,
                                shape='fm' if state!='boss' else 'metal',attack=.015)
                    place(mix,at+beat*BEAT,melody,{'menu':.15,'explore':.092,'combat':.12,'boss':.15}[state],
                          -.30 if note%2 else .27,[(.75*BEAT,.36),(1.5*BEAT,.17),(2.25*BEAT,.084)])
            if bar in [5,11,15]:
                rise=grain(.92,470,3800,.52,.65)
                place(mix,at+2*BEAT,rise,.083 if state=='boss' else .05,.27,[(.21,.17)])
        encode('music-'+state,.79*np.tanh(mix * 1.65),'112k')


def render_rot():
    loop = np.zeros((round(12 * RATE), 2))
    t = clock(12)
    loop += (.013*np.sin(TAU*57*t)*(1 + .55*np.cos(TAU*t/4)))[:,None]
    loop += .008*np.column_stack((noise(t,230,1100), noise(t,290,1550)))
    for i, at in enumerate([.81,2.4,4.6,7.02,9.12,11.31]):
        side = .53 if i % 2 else -.55
        place(loop, at, grain(.91,260,2260,.37,.11), .11, side, [(.35,.25)])
        place(loop, at+.31, tone(.55,838-52*i,254,.18,'fm',.011), .060, -side, [(.41,.19)])
    encode('amb-rot', .79*np.tanh(loop*1.6), '72k')

    harmony = [(42,[54,57,60,64]), (38,[50,53,57,64]), (46,[58,61,65,68]), (41,[53,56,60,66]),
               (42,[54,57,60,69]), (37,[49,52,55,61]), (44,[56,59,61,66]), (41,[53,56,59,65])]
    heartbeat = combine((0,.77,tone(.31,75,37,.11,'drive')), (.19,.58,tone(.26,88,44,.083,'sine')))
    breath = grain(.45,360,3600,.16,.035)
    for mood in ['explore','combat','boss']:
        score = np.zeros((round(16*4*BEAT*RATE),2))
        intensity = {'explore':.65,'combat':.95,'boss':1.16}[mood]
        for bar in range(16):
            root,notes = harmony[bar//2]
            at = bar*4*BEAT
            if bar%2==0:
                for voice,note in enumerate(notes):
                    place(score,at-.33*BEAT+voice*.05,pad(note,(8.30+voice*.17)*BEAT,voice),
                          .063*intensity, (voice-1.5)*.37,[(.75*BEAT,.25),(1.6*BEAT,.13)])
            for q in ([0,2.5] if mood=='explore' else [0,1.5,2.5,3.35]):
                place(score,at+q*BEAT,heartbeat,.25*intensity)
                place(score,at+q*BEAT,bass(root-12+(12 if q>3 else 0),.55,.56 if mood=='boss' else .18),.17*intensity)
            notes_to_play = [(1.25,notes[2]+12),(2.75,notes[1]+12)] if bar%2==0 else [(2.25,notes[0]+12)]
            for q,note in notes_to_play:
                place(score,at+q*BEAT,tone(.84,midi(note),decay=.285,shape='fm',attack=.035),
                      .10*intensity,-.48 if bar%2 else .43,[(.75*BEAT,.32),(1.5*BEAT,.18)])
            if mood!='explore':
                for q in [1.01,2.05,3.03]:
                    place(score,at+q*BEAT,breath,.11*intensity,.35 if q<2 else -.35)
            if mood=='boss':
                place(score,at+2*BEAT,tone(.65,midi(root+6),midi(root),.30,'metal',.039),.10,-.17)
        encode('music-rot-'+mood,.82*np.tanh(score*1.6),'96k')


def render_data():
    t = clock(12)
    ambient = np.zeros((len(t), 2))
    carrier = .015*np.sin(TAU*62*t)*(1+.31*np.sin(TAU*t/4)) + .007*np.sin(TAU*124*t)
    ambient += carrier[:,None]
    ambient += .007*np.column_stack((noise(t,240,2190), noise(t,290,2420)))
    for i, at in enumerate([.24,2.06,4.23,6.52,8.20,10.31]):
        side = .54 if i % 2 else -.54
        place(ambient, at, clicks(5,.082,460+i*103), .073, side, [(.285,.33),(.58,.14)])
        place(ambient, at+.28, tone(.74,726-42*i,326,.22,'fm',.026), .067, -side, [(.41,.19)])
    encode('amb-data', .82*np.tanh(ambient*1.6), '72k')

    chords = [(39,[51,54,58,65]),(43,[55,58,62,69]),(38,[50,54,57,65]),(41,[53,56,60,67]),
              (39,[51,54,58,66]),(36,[48,52,55,62]),(38,[50,53,57,64]),(34,[46,50,53,61])]
    pulse = combine((0,.83,tone(.27,101,43,.104,'drive')),(.016,.36,grain(.13,740,6710,.056)))
    glitch = grain(.18,1760,7800,.048,.009)
    for mood in ['explore','combat','boss']:
        score = np.zeros((round(16*4*BEAT*RATE),2))
        intensity = {'explore':.65,'combat':.95,'boss':1.16}[mood]
        for bar in range(16):
            root,notes = chords[bar//2]
            at = bar*4*BEAT
            if bar%2==0:
                for voice,note in enumerate(notes):
                    if mood=='boss' and voice==2: note+=1
                    place(score,at-.25*BEAT+voice*.055,pad(note,(8.30+voice*.14)*BEAT,voice),
                          .063*intensity, (voice-1.5)*.37,[(.75*BEAT,.25),(1.6*BEAT,.13)])
            for q in ([0,2.75] if mood=='explore' else [0,.75,1.5,2.5,3.35]):
                place(score,at+q*BEAT,pulse,.24*intensity)
                place(score,at+q*BEAT,bass(root-12+(12 if q>3 else 0),.55,.56 if mood=='boss' else .18),.17*intensity)
            notes_to_play = [(1.25,notes[2]+12),(2.75,notes[1]+12)] if bar%2==0 else [(2.25,notes[0]+12)]
            for q,note in notes_to_play:
                place(score,at+q*BEAT,tone(.74,midi(note),decay=.285,shape='fm',attack=.035),
                      .10*intensity,-.48 if bar%2 else .43,[(.75*BEAT,.32),(1.5*BEAT,.18)])
            if mood!='explore':
                for q in [1.01,2.10,3.03,3.78]:
                    place(score,at+q*BEAT,glitch,.12*intensity,.35 if q<2 else -.35)
            if mood=='boss':
                for q in [0,2]:
                    place(score,at+q*BEAT,tone(.84,midi(root+6),midi(root),.34,'metal',.039),.10,(-1+q)*.25)
        encode('music-data-'+mood,.82*np.tanh(score*1.6),'96k')


def render_zero():
    t = clock(12)
    carrier = (.019*np.sin(TAU*48*t)+.010*np.sin(TAU*72.25*t)) * (1+.24*np.cos(TAU*t/4))
    ambient = np.column_stack((carrier+.009*noise(t,281,1400),carrier+.009*noise(t,347,1630)))
    for i, at in enumerate([.35,2.4,4.7,7.1,10.05]):
        chime = tone(1.46, 443+i*73, 220+i*66, .52, 'metal', .12)
        place(ambient,at,chime,.079,(-1)**i*.58,[(.52,.38),(.91,.18)])
    encode('amb-zero', .79*np.tanh(ambient*1.6), '72k')

    chords = [(37,[49,56,60,64,68]),(33,[45,52,56,59,64]),(40,[52,56,59,63,67]),(35,[47,50,54,57,65]),
              (37,[49,56,60,64,69]),(45,[45,52,56,60,64]),(34,[46,53,57,61,64]),(36,[48,51,55,59,66])]
    kick = combine((0,.93,tone(.41,122,38,.148,'drive')),(.012,.29,grain(.23,210,6300,.062)))
    dust = grain(.21,2430,8100,.046,.014)
    for mood, power in [('explore',.64),('combat',.96),('boss',1.18)]:
        score = np.zeros((round(16*4*BEAT*RATE),2))
        for bar in range(16):
            root,notes = chords[bar//2]
            at = bar*4*BEAT
            if bar%2==0:
                for voice,note in enumerate(notes):
                    transposed = note + (12 if mood=='boss' and voice in (1,4) else 0)
                    place(score,at-0.18*BEAT+.063*voice,pad(transposed,(8.21+.18*voice)*BEAT,voice),
                          .054*power, (voice-2)*.34,[(.75*BEAT,.24),(1.5*BEAT,.16)])
            pattern = [0,2.75] if mood=='explore' else [0,.5,1.42,2,2.75,3.55] if mood=='boss' else [0,1.45,2,3.25]
            for i, beat in enumerate(pattern):
                place(score,at+beat*BEAT,kick,.20*power)
                place(score,at+beat*BEAT,bass(root-12+int(i%3==2)*12,.44,.49 if mood=='boss' else .23),.19*power)
            motif = [(0.75,notes[4]),(1.75,notes[3]),(2.5,notes[2]+12),(3.25,notes[3]+12)] if bar%2==0 else [(1.25,notes[1]+12),(3.0,notes[4]+12)]
            if mood!='boss': motif=motif[::2]
            for i,(beat,note) in enumerate(motif):
                striking = tone(.85,midi(note),decay=.285,shape='fm' if mood=='boss' else 'metal',attack=.045)
                place(score,at+beat*BEAT,striking,.097*power,(-1)**i*.47,[(.75*BEAT,.32),(1.5*BEAT,.16)])
            if mood!='explore':
                for beat in [.25,.78,1.76,2.23,3.02,3.64]: place(score,at+beat*BEAT,dust,.093*power,(-1)**bar*.36)
            if mood=='boss':
                bell=tone(1.8,midi(root+12),midi(root+12),.68,'metal',.09)
                place(score,at+1.5*BEAT,bell,.148,(-1)**bar*.28,[(.5*BEAT,.26)])
        encode('music-zero-'+mood,.82*np.tanh(score*1.6),'96k')


def render_districts():
    for name, beat, roots in [('slum', 60/103, [39,35,42,37]), ('iron', 60/126, [36,36,39,34])]:
        industrial = name == 'iron'
        kick = tone(.31, 99 if industrial else 127, 34, .095, 'drive')
        percussion = combine((0,.59,grain(.31,760,6900,.071)),(.031,.60,tone(.28,418 if industrial else 256,121,.12,'metal')))
        for state in ['explore', 'combat', 'boss']:
            mix = np.zeros((round(16*4*beat*RATE),2))
            intensity = ['explore','combat','boss'].index(state)
            for bar in range(16):
                at = bar*4*beat
                root = roots[(bar//2)%len(roots)]
                if bar%2 == 0:
                    voicing = [12,19,25,30] if industrial else [12,15,22,26]
                    for i, interval in enumerate(voicing):
                        place(mix, at-.3*beat+i*.065, pad(root+interval,8.35*beat,i+int(industrial)),
                              .047 if intensity < 2 else .035,(i-1.5)*.37,[(.42,.15)])
                positions = [0,2.50] if not intensity else [0, .75, 1.50, 2.5, 3.25]
                for i, subdivision in enumerate(positions):
                    offset = (7 if industrial else 12) if i == 3 else 0
                    place(mix,at+subdivision*beat,bass(root+offset,1.0 if not intensity else .52, industrial),
                          .14+.035*intensity)
                for k, interval in enumerate([26, 22, 19] if not industrial else [24, 30, 25]):
                    if (bar+k)%3 or intensity == 2:
                        motif = tone((.28+.07*k)*beat,midi(root+interval),midi(root+interval)*.995,.12,
                                     'metal' if industrial else 'fm')
                        place(mix,at+(k+.5)*beat,motif,.078 if intensity == 0 else .094,(k-1)*.52,[(.75*beat,.28)])
                if intensity:
                    rhythm = [0, 1, 2, 3.5] if industrial else [0, 1.50, 2.75]
                    for subdivision in rhythm:
                        place(mix,at+subdivision*beat,kick,.20 + .03*intensity)
                    for subdivision in [1,3]:
                        place(mix,at+subdivision*beat,percussion,.12+.03*intensity,-.21)
                elif industrial:
                    place(mix,at+2*beat,percussion,.061,.55,[(.32,.19)])
            encode('music-'+name+'-'+state, np.tanh(mix * 2.2)*.82, '88k')

    mix = ambience('platform') * .64
    for at, side in [(1.4,-.64),(4.5,.51),(8.3,-.67),(10.2,.61)]:
        place(mix,at,grain(.86,190,5100,.31,.12),.073,side,[(.31,.27)])
        place(mix,at+.55,tone(.37,290,96,.17,'metal',.03),.078,-side)
    encode('amb-slums',mix,'64k')


if __name__ == '__main__':
    import sys
    selection = sys.argv[1:]
    if not selection or 'effects' in selection:
        render_fx()
    if not selection or 'districts' in selection:
        render_districts()
    if not selection or 'original' in selection:
        for zone in ['safe','tunnel','platform','danger','foundry']:
            encode('amb-'+zone,ambience(zone),'72k')
        render_music()
        render_rot()
        render_data()
        render_zero()
