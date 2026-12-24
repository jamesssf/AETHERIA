"""Composes and renders the rotating focus music (stereo MP3s in audio/). Each piece: its own key, pulse, instruments and a short
theme that returns, with layers entering and leaving. Run: python3 tools/render_tracks.py [name ...]"""
import numpy as np, sys, os, subprocess, functools
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
hz = lambda m: 440 * 2 ** ((m - 69) / 12); T = lambda d: np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def decay(m, d, parts, a=.004): # struck or plucked: (ratio, level, decay rate)
    t = T(d); x = sum(l * np.sin(2 * np.pi * hz(m) * r * t + r) * np.exp(-t * k) for r, l, k in parts if hz(m) * r < 9000)
    return x * np.minimum(1, t / a) * np.minimum(1, (d - t) / .08)
@functools.lru_cache(None)
def voice(kind, m, d):
    if kind == 'harp': return decay(m, 3.2, [(k, k ** -1.4, .9 + .75 * k) for k in range(1, 9)])
    if kind == 'felt': return lp(decay(m, 4.5, [(k * (1 + .0004 * k * k), k ** -1.7, .55 + .4 * k) for k in range(1, 9)], .012), 1700)
    if kind == 'kalimba': return decay(m, 2.2, [(1, 1, 2.6), (2, .12, 4), (5.42, .22, 11), (8.9, .06, 18)], .002)
    if kind == 'marimba': return decay(m, 1.4, [(1, 1, 4.2), (3.98, .28, 12), (9.2, .06, 25)], .003)
    if kind == 'bell': return decay(m, 6, [(1, .9, .75), (2.01, .3, 1.1), (2.76, .28, 1.5), (5.4, .1, 2.8)], .006)
    if kind == 'keys':
        t = T(min(4, d + 1.6)); f = hz(m); return np.sin(2 * np.pi * f * t + 1.1 * np.exp(-3 * t) * np.sin(2 * np.pi * f * t)) * np.exp(-t * .9) * (1 + .12 * np.sin(2 * np.pi * 4.2 * t)) * np.minimum(1, t / .006) * np.minimum(1, (t[-1] - t) / .4)
    if kind == 'flute':
        t = T(d + .5); vib = .0045 * np.sin(2 * np.pi * 4.8 * t) * np.clip((t - .35) / .6, 0, 1); ph = 2 * np.pi * np.cumsum(hz(m) * (1 + vib)) / SR
        br = lp(np.random.default_rng(m).normal(0, 1, len(t)), 2500) * .05
        return (np.sin(ph) + .16 * np.sin(2 * ph) + .06 * np.sin(3 * ph) + br) * np.minimum(1, t / .12) * np.clip((d + .5 - t) / .5, 0, 1)
    if kind == 'horn':   # warm brass-and-strings blend that swells into each note
        t = T(d + .7); vib = .003 * np.sin(2 * np.pi * 5 * t) * np.clip((t - .4) / .6, 0, 1); ph = 2 * np.pi * np.cumsum(hz(m) * (1 + vib)) / SR; sw = np.minimum(1, t / .22)
        return sum(k ** -1.5 * np.sin(k * ph + k) * sw ** (1 + k * .5) for k in range(1, 9)) * (.75 + .25 * np.sin(np.pi * np.clip(t / d, 0, 1))) * np.clip((d + .7 - t) / .7, 0, 1)
    if kind == 'boom': t = T(2.4); return np.sin(2 * np.pi * (44 * t + 7 * (1 - np.exp(-t * 18)))) * np.exp(-t * 2.4) + lp(np.random.default_rng(8).normal(0, 1, len(t)), 400) * np.exp(-t * 9) * .5
    if kind == 'bass': t = T(d); return (np.sin(2 * np.pi * hz(m) * t) + .22 * np.sin(4 * np.pi * hz(m) * t)) * np.minimum(1, t / .03) * np.exp(-t * .5) * np.minimum(1, (d - t) / .15)
    if kind == 'drum': t = T(.7); return np.sin(2 * np.pi * (62 * t + 9 * (1 - np.exp(-t * 26)))) * np.exp(-t * 7.5)
    if kind == 'tap': t = T(.16); return hp(lp(np.random.default_rng(5).normal(0, 1, len(t)), 3200), 500) * np.exp(-t * 48)
    if kind == 'shaker': t = T(.13); return hp(np.random.default_rng(6).normal(0, 1, len(t)), 5200) * np.exp(-t * 40) * np.minimum(1, t / .02) * .5
@functools.lru_cache(None)
def pad(m, d, side, bright):
    t = T(d + 3); f = hz(m); x = 0
    for det in (-6, 5) if side else (-4, 7):
        g = f * 2 ** (det / 1200); x = x + sum(k ** -(2.3 - bright) * np.sin(2 * np.pi * g * k * t + det + k + side) for k in range(1, 7))
    return x * np.clip(t / 2.6, 0, 1) * np.clip((d + 3 - t) / 3, 0, 1) * (1 + .1 * np.sin(2 * np.pi * .11 * t + side * 2 + m))

class Piece:
    def __init__(s, secs, seed): s.N = int((secs + 7) * SR); s.d = np.zeros((2, s.N)); s.w = np.zeros((2, s.N)); s.r = np.random.default_rng(seed); s.secs = secs
    def put(s, x, at, vol, pan=0, wet=.3):
        i = int(max(0, at) * SR); n = min(len(x), s.N - i)
        if n <= 0: return
        for c, g in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))): y = x[:n] * vol * g; s.d[c, i:i + n] += y; s.w[c, i:i + n] += y * wet
    def note(s, k, m, at, d=1., vol=.1, pan=0, wet=.35): s.put(voice(k, int(m), round(float(d), 3)), at + s.r.normal(0, .007), vol * s.r.uniform(.85, 1.08), pan, wet)
    def pads(s, ch, at, d, vol, bright=0):
        for m in ch:
            for c in (0, 1): i = int(at * SR); x = pad(m, round(d, 3), c, bright); n = min(len(x), s.N - i); s.d[c, i:i + n] += x[:n] * vol; s.w[c, i:i + n] += x[:n] * vol * .5
    def done(s, name, top=5200, room=2.8, fin=3):
        t = T(room); g = np.random.default_rng(9); o = []
        for c in (0, 1): ir = lp(g.normal(0, 1, len(t)), 3600) * np.exp(-t * 6.9 / room) * np.minimum(1, t / .015); ir /= np.sqrt((ir ** 2).sum()); o.append(s.d[c] + fftconvolve(s.w[c], ir)[:s.N] * .95)
        x = hp(lp(np.array(o), top), 35); x *= 10 ** (-20.5 / 20) / np.sqrt((x ** 2).mean()); x = np.tanh(x * 1.1) / 1.1
        t = np.arange(s.N) / SR; x *= np.clip(t / fin, 0, 1) * np.clip((s.secs + 6.5 - t) / 6, 0, 1); x *= min(1, .85 / np.abs(x).max())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/{name}.mp3'], input=(x.T * 32767).astype('<i2').tobytes(), check=True)
        print(name, round(s.N / SR), 's peak', round(np.abs(x).max(), 2))
def theme(r, scale, rhythm, start):   # a short singable line: small steps, a leap now and then, home at the end
    i = start; out = []
    for k, (b, d) in enumerate(rhythm): out.append((b, d, scale[i])); i = int(np.clip(i + r.choice([-2, -1, -1, 1, 1, 2, 3], p=[.1, .22, .18, .2, .15, .1, .05]), 0, len(scale) - 1))
    return out

def meadow():      # Meadow Waltz: harp in three, flute theme, D major
    bt = 60 / 92; bar = 3 * bt; n = 76; p = Piece(n * bar, 11); C = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 71], [43, 55, 59, 62, 67], [45, 52, 61, 64, 69], [50, 57, 62, 66, 69], [52, 55, 59, 64, 67], [43, 55, 59, 62, 66], [45, 57, 61, 64, 67]]
    S = [69, 71, 74, 76, 78, 81, 83]; A = theme(p.r, S, [(0, 2, ), (2, 1), (3, 2), (5, 1), (6, 3), (9, 1), (10, 1), (11, 1)], 2); B = theme(p.r, S, [(0, 3), (3, 1.5), (4.5, 1.5), (6, 2), (8, 1), (9, 3)], 4)
    for b in range(n):
        c = C[b % 8]; t = b * bar; 
        if b % 2 == 0: p.pads(c[1:4], t, bar * 2, .010 if 24 <= b < 60 else .007)
        for k, i in enumerate([0, 2, 3, 4, 3, 2]): p.note('harp', c[i], t + k * bt / 2, vol=.10 if k else .15, pan=-.35 + k * .12)
        if b % 4 == 0 and (12 <= b < 36 or 48 <= b < 68):
            for q, d, m in (A if (b // 4) % 4 != 2 else B): p.note('flute', m, t + q * bt, d * bt * .95, .055, .2, .6)
        if 36 <= b < 48 and b % 2 == 0: p.note('bell', c[4] + 12, t + bt, vol=.05, pan=.4, wet=.7)
    p.done('meadow')
def tide():        # Low Tide: kalimba, marimba and a soft hand drum, F pentatonic, gentle groove
    bt = 60 / 84; bar = 4 * bt; n = 52; p = Piece(n * bar, 23); C = [[41, 53, 57, 60, 67], [46, 53, 58, 62, 65], [38, 53, 57, 60, 65], [36, 52, 55, 60, 67]]
    S = [65, 67, 69, 72, 74, 77, 79]; A = theme(p.r, S, [(0, 1), (1.5, .5), (2, 1), (3.5, .5), (4, 1.5), (5.5, 1), (6.5, 1)], 3); B = theme(p.r, S, [(0, .5), (.5, .5), (1.5, 1), (3, 1), (4.5, .5), (5, 2)], 5)
    for b in range(n):
        c = C[(b // 2) % 4]; t = b * bar; full = 8 <= b < 24 or 30 <= b < 46
        if b % 2 == 0: p.pads(c[1:4], t, bar * 2, .008)
        for k, i in enumerate([1, 3, 2, 4, 1, 3, 4, 2]):
            if k != 6 or b % 2: p.note('marimba', c[i], t + k * bt / 2 + (.03 if k % 2 else 0), vol=.075, pan=-.4 if k % 2 else -.15)
        for q in (0, 2.5): p.note('bass', c[0], t + q * bt, 1.4 * bt, .16, 0, .05)
        if full:
            for q in (0, 1.5, 2.5): p.note('drum', 0, t + q * bt, vol=.20 if q == 0 else .12, wet=.12)
            for q in (1, 3): p.note('tap', 0, t + q * bt, vol=.035, pan=.25)
            for q in range(8): p.note('shaker', 0, t + (q * .5 + (.06 if q % 2 else 0)) * bt, vol=.022 if q % 2 else .013, pan=.5, wet=.1)
        if b % 2 == 0 and 4 <= b < 48 and b % 8 != 6:
            for q, d, m in (B if b % 8 == 4 else A): p.note('kalimba', m, t + q * bt, vol=.11, pan=.25, wet=.45)
    p.done('tide', 6500, 2.0)
def snow():        # First Snow: felt piano alone in a big quiet room, A minor / C major
    bt = 60 / 63; bar = 4 * bt; n = 40; p = Piece(n * bar, 31); C = [[45, 52, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62], [45, 52, 60, 64], [38, 53, 57, 62], [41, 53, 57, 60], [40, 52, 56, 59]]
    S = [69, 71, 72, 74, 76, 79, 81]; A = theme(p.r, S, [(0, 1.5), (1.5, .5), (2, 2), (4, 1), (5, 1), (6, 2)], 4); B = theme(p.r, S, [(.5, .5), (1, 1), (2, 1), (3, 1), (4, 3)], 2)
    for b in range(n):
        c = C[b % 8]; t = b * bar
        for k, i in enumerate([0, 1, 2, 3, 2, 1]): p.note('felt', c[i], t + k * bt * 2 / 3, vol=.17 if k == 0 else .085, pan=-.25, wet=.5)
        if b % 2 == 0 and b >= 4 and b % 16 < 13:
            for q, d, m in (A if (b // 2) % 4 < 2 else B): p.note('felt', m, t + q * bt, vol=.16, pan=.2, wet=.6)
        if 16 <= b < 34 and b % 2 == 0: p.pads([c[0] + 12, c[2], c[3]], t, bar * 2, .009)
        if b % 4 == 3: p.note('bell', c[2] + 24, t + 2 * bt, vol=.028, pan=.5, wet=.9)
    p.done('snow', 4200, 4.0)
def drift():       # Sky Drift: slow glass bells over wide pads, E lydian, almost no pulse
    bar = 8.0; n = 19; p = Piece(n * bar, 47); C = [[40, 52, 59, 64, 68], [42, 54, 61, 64, 70], [37, 52, 56, 64, 71], [45, 52, 57, 64, 68]]; S = [71, 73, 76, 78, 80, 83, 85, 88]
    for b in range(n):
        c = C[b % 4]; t = b * bar; p.pads(c[1:], t, bar, .013, .25); p.put(pad(c[0], bar, 0, 0), t, .035, 0, .1); at = t + p.r.uniform(.2, 1.2); i = int(p.r.integers(2, 6))
        while at < t + bar - .3: p.note('bell', S[i], at, vol=.06, pan=p.r.uniform(-.6, .6), wet=.8); i = int(np.clip(i + p.r.integers(-2, 3), 0, 7)); at += p.r.choice([.75, 1.5, 1.5, 2.25])
        if b % 4 in (1, 3) and b > 2: p.note('flute', c[4] + 0, t + 1, 5.5, .035, -.2, .8)
    p.done('drift', 5000, 4.5)
def lantern():     # Lantern Beat: warm electric keys over a slow soft beat, G major sevenths
    bt = 60 / 74; bar = 4 * bt; n = 46; p = Piece(n * bar, 59); C = [[43, 54, 59, 62, 66], [40, 55, 59, 62, 66], [45, 55, 60, 64, 67], [38, 54, 57, 60, 64]]; S = [67, 69, 71, 74, 76, 79, 81]
    A = theme(p.r, S, [(.5, .5), (1, 1), (2.5, .5), (3, 1.5), (5, .5), (5.5, 1.5)], 3); B = theme(p.r, S, [(0, 1.5), (2, .5), (2.5, 1), (4, 2.5)], 4)
    for b in range(n):
        c = C[b % 4]; t = b * bar; beat = 4 <= b < 22 or 26 <= b < 42
        for q, v in ((0, .07), (2.5, .05)):
            for j, m in enumerate(c[1:]): p.note('keys', m, t + q * bt + j * .018, 1.8 * bt, v, -.3 + j * .2, .3)
        p.note('bass', c[0], t, 2 * bt, .17, 0, .04); p.note('bass', c[0] + (7 if b % 2 else 0), t + 2.5 * bt, bt, .12, 0, .04)
        if beat:
            for q in (0, 2.25 if b % 2 else 2.5): p.note('drum', 0, t + q * bt, vol=.26, wet=.06)
            for q in (1, 3): p.note('tap', 0, t + q * bt + .012, vol=.075, wet=.3)
            for q in range(8): p.note('shaker', 0, t + (q * .5 + (.09 if q % 2 else 0)) * bt, vol=.016, pan=.4, wet=.1)
        if b % 2 == 0 and b >= 6 and b % 12 < 10:
            for q, d, m in (A if b % 4 == 0 else B): p.note('felt' if b < 26 else 'kalimba', m, t + q * bt, vol=.13, pan=.25, wet=.5)
    p.done('lantern', 5200, 1.8)
def ember():       # Ember Walk: plucked pattern in seven over a drone, D dorian, a little mysterious
    e = 60 / 132; bar = 7 * e; n = 52; p = Piece(n * bar, 71); C = [[38, 50, 57, 62, 65], [38, 50, 57, 60, 64], [36, 52, 55, 60, 67], [43, 50, 55, 59, 65]]; S = [69, 71, 72, 74, 77, 79, 81]
    A = theme(p.r, S, [(0, 3), (3, 2), (5, 2), (7, 4), (11, 3)], 3); B = theme(p.r, S, [(0, 2), (2, 1), (3, 4), (7, 2), (9, 5)], 5)
    for b in range(n):
        c = C[(b // 2) % 4]; t = b * bar
        if b % 2 == 0: p.pads([c[1], c[2]], t, bar * 2, .011)
        for k, i in enumerate([1, 3, 4, 2, 3, 4, 3]): p.note('harp', c[i] + (12 if k == 2 and b % 4 == 3 else 0), t + k * e, vol=.13 if k in (0, 3, 5) else .08, pan=(-.4, .1, .35)[k % 3])
        if 6 <= b < 44 and not 24 <= b < 28:
            for q, v in ((0, .2), (3, .11), (5, .13)): p.note('drum', 0, t + q * e, vol=v, wet=.2)
        if b % 2 == 0 and b >= 8 and b % 16 < 13:
            for q, d, m in (A if (b // 2) % 3 else B): p.note('flute' if (b // 16) % 2 == 0 else 'bell', m, t + q * e, d * e * .95, .055, .15, .6)
    p.done('ember', 5600, 2.6)
# Aurex's theme: the melody shared by the title screen and the story.
TH1 = [(0, 2, 74), (2, 1, 76), (3, 2, 78), (5, 1, 81), (6, 1, 79), (7, 1, 78), (8, 1, 76), (9, 3, 69)]
TH2 = [(0, 2, 71), (2, 1, 74), (3, 2, 76), (5, 1, 78), (6, 2, 76), (8, 1, 73), (9, 3, 74)]
CH = {'D': [38, 50, 57, 62, 66], 'Bm': [35, 47, 54, 59, 62], 'G': [31, 43, 55, 59, 62], 'A': [33, 45, 57, 61, 64], 'Em': [40, 52, 55, 59, 64], 'F#': [30, 42, 54, 58, 61], 'Bb': [34, 46, 53, 58, 62], 'Gm': [31, 43, 55, 58, 62], 'Dm': [38, 50, 57, 62, 65]}
PR = ['D', 'Bm', 'G', 'A', 'G', 'D', 'A', 'D']
def rolls(p, c, t, bt, vol, up=12):
    for k, i in enumerate([1, 2, 3, 4, 3, 2]): p.note('harp', CH[c][i] + up, t + k * bt / 2, vol=vol * (1.4 if k == 0 else 1), pan=-.4 + k * .14, wet=.5)
def title():       # opens softly, then the whole band takes up the theme
    bt = 60 / 74; bar = 3 * bt; p = Piece(28 * bar, 101)
    for b in range(28):
        c = PR[b % 8] if b < 24 else ['G', 'A', 'D', 'D'][b - 24]; t = b * bar; big = 12 <= b < 24
        p.pads(CH[c][1:], t, bar, .016 if big else .010, .2 if big else 0); rolls(p, c, t, bt, .085, 12 if b < 12 or b > 23 else 0)
        p.note('bass', CH[c][0] + (12 if CH[c][0] < 36 else 0), t, bar, .15 if big else .08, 0, .1)
        if big: p.note('boom', 0, t, vol=.16 if b % 4 == 0 else .07, wet=.4); [p.note('drum', 0, t + q * bt, vol=.07, wet=.3) for q in (1, 2)]
    for at, th, v, k, up in [(4, TH1, .07, 'flute', 0), (8, TH2, .07, 'flute', 0), (12, TH1, .075, 'horn', -12), (16, TH2, .075, 'horn', -12), (20, TH1, .075, 'horn', -12), (12, TH1, .04, 'flute', 12), (20, TH1, .045, 'flute', 0), (24, TH2, .06, 'flute', 0)]:
        for q, d, m in th: p.note(k, m + up, (at * 3 + q) * bt, d * bt * .97, v, .15 if k == 'flute' else -.15, .55)
    p.done('title', 6500, 3.4, .4)
def prologue():    # scored to the six story pictures, nine seconds each
    bt = .75; bar = 2.25; p = Piece(56, 103); say = lambda k, th, at, v, up=0, s=1: [p.note(k, m + up, at + q * bt * s, d * bt * s * .97, v, .1, .6) for q, d, m in th]
    def bed(cs, at, v, br=.1): [p.pads(CH[c][1:], at + i * bar, bar, v, br) or p.note('bass', CH[c][0] + (12 if CH[c][0] < 36 else 0), at + i * bar, bar, v * 9, 0, .1) for i, c in enumerate(cs)]
    bed(PR[:4], 0, .014, .2); [rolls(p, c, i * bar, bt, .09) for i, c in enumerate(PR[:4])]; say('horn', TH1, 0, .07, -12); say('flute', TH1, 0, .045)                       # the dance
    bed(PR[4:], 9, .015, .2); [rolls(p, c, 9 + i * bar, bt, .1, 0) for i, c in enumerate(PR[4:])]; say('horn', TH2, 9, .075, -12); say('flute', TH2, 9, .04, 12)             # the Flowkeepers
    for i in range(12): p.note('drum', 0, 9 + i * bt, vol=.16 if i % 3 == 0 else .07, wet=.25); p.note('shaker', 0, 9 + i * bt + bt / 2, vol=.02, pan=.4)
    bed(['G', 'Gm', 'Bm', 'F#'], 18, .010, 0); say('felt', [(0, 2, 78), (2, 1, 76), (3, 2, 74), (5, 1, 73), (6, 2, 71), (8, 1, 69), (9, 3, 66)], 18, .17)                    # Aurex sleeps
    for d, m in [(0, 86), (1.6, 85), (3.6, 81), (6.2, 78)]: p.note('bell', m, 27.2 + d, vol=.055, pan=.3, wet=.9)                                                          # the Stillness: motion thins out and stops
    for c, at in ((46, 27), (53, 27), (57, 29), (64, 31)): p.pads([c], at, 36 - at, .014)
    for i, m in enumerate((38, 37, 34)): at = 36.4 + i * 2.6; p.note('boom', 0, at, vol=.34, wet=.5); p.pads([m, m + 12, m + 19], at, 2.4, .014, .15); p.note('bell', m + 48, at + .05, vol=.06, pan=(-.5, 0, .5)[i], wet=.9); p.note('bell', m + 49, at + .3, vol=.025, pan=(.4, .2, -.4)[i], wet=.9)   # three Wardens, one by one
    say('flute', TH1[:5], 45.3, .075); bed(['D'], 45.2, .006, 0); bed(['G', 'A'], 47.5, .011, .1)                                                                          # the shrine: the theme returns, alone
    [rolls(p, c, at, bt, v) for c, at, v in (('G', 47.5, .06), ('A', 49.75, .09), ('D', 52, .11), ('D', 54.25, .07))]
    p.pads(CH['D'][1:] + [69, 74], 52, 4.5, .015, .25); p.note('boom', 0, 52, vol=.3, wet=.5); p.note('bass', 38, 52, 4, .16)
    say('horn', [(0, 1, 69), (1, 5, 74)], 51.25, .085, -12); say('flute', [(0, 1, 76), (1, 4.6, 78)], 51.25, .055); p.note('bell', 86, 52, vol=.05, wet=.9)
    p.done('prologue', 6500, 3.6, .3)
def voyage():      # a Warden's farewell and the road ahead: the theme at a travelling lilt
    e = .27; bar = 6 * e; p = Piece(40 * bar, 107); al = lambda k, th, b, v, up=0: [p.note(k, m + up, b * bar + q * 2 * e * .5 * 2, d * 2 * e * .97, v, .12, .5) for q, d, m in th]
    for b in range(40):
        c = PR[(b // 2) % 8] if b < 32 else ['G', 'A', 'D', 'D'][(b - 32) // 2]; t = b * bar; big = 16 <= b < 32
        if b % 2 == 0: p.pads(CH[c][1:], t, bar * 2, .013 if big else .009, .15 if big else 0); p.note('bass', CH[c][0] + (12 if CH[c][0] < 36 else 0), t, bar * 1.8, .13, 0, .1)
        for k, i in enumerate([1, 3, 4, 2, 4, 3]): p.note('harp', CH[c][i] + 12, t + k * e, vol=.10 if k % 3 == 0 else .065, pan=(-.4, 0, .4)[k % 3], wet=.45)
        if b >= 4: p.note('drum', 0, t, vol=.16, wet=.2); p.note('drum', 0, t + 3 * e, vol=.09, wet=.2); p.note('drum', 0, t + 5 * e, vol=.05, wet=.2)
        if big: p.note('shaker', 0, t + 2 * e, vol=.02, pan=.4); p.note('shaker', 0, t + 5 * e, vol=.02, pan=.4)
    def sing(k, th, b, v, up=0):
        for q, d, m in th: p.note(k, m + up, b * bar + q * 4 * e, d * 4 * e * .97, v, .12, .5)
    sing('flute', TH1, 0, .07); sing('flute', TH2, 8, .07); sing('horn', TH1, 16, .07, -12); sing('horn', TH2, 24, .07, -12); sing('flute', TH1, 16, .035, 12); sing('flute', TH2, 24, .04, 12); sing('flute', TH2[4:], 32 - 4, .0001)
    p.done('voyage', 6200, 2.8, .4)
def awakening():   # the ending: one held breath, then the theme at full height, and a quiet farewell
    bt = .8; bar = 3 * bt; p = Piece(30 * bar, 109)
    p.pads([50, 57], 0, bar * 2, .012); [p.note('bell', m, a, vol=.05, wet=.9) for a, m in ((.4, 81), (1.6, 86), (2.8, 90))]; p.note('boom', 0, bar * 2 - .02, vol=.4, wet=.5)
    for b in range(2, 30):
        i = b - 2; c = PR[i % 8] if i < 24 else ['G', 'A', 'D', 'D'][i - 24]; t = b * bar; big = i < 16
        p.pads(CH[c][1:] + ([CH[c][3] + 12] if big else []), t, bar, .016 if big else .011, .28 if big else .05); rolls(p, c, t, bt, .1 if big else .08); p.note('bass', CH[c][0] + (12 if CH[c][0] < 36 else 0), t, bar, .17 if big else .08, 0, .1)
        if big: p.note('boom', 0, t, vol=.2 if i % 4 == 0 else .08, wet=.4); [p.note('drum', 0, t + q * bt, vol=.09, wet=.3) for q in (1, 2, 2.5)]
        if i % 8 == 0: p.note('bell', 86, t, vol=.05, pan=.3, wet=.9)
    for at, th, k, v, up in [(2, TH1, 'horn', .09, -12), (6, TH2, 'horn', .09, -12), (10, TH1, 'horn', .09, -12), (14, TH2, 'horn', .09, -12), (2, TH1, 'flute', .045, 12), (10, TH1, 'flute', .05, 12), (14, TH2, 'flute', .05, 12), (10, TH1, 'horn', .05, 0), (18, TH1, 'felt', .16, 0), (22, TH2, 'flute', .065, 0)]:
        for q, d, m in th: p.note(k, m + up, at * bar + q * bt, d * bt * .97, v, .15 if k == 'flute' else -.1, .6)
    p.done('awakening', 7000, 3.8, .2)
def caravan():     # the merchant: a sly little tune on plucked strings and hand drum, D harmonic minor
    bt = 60 / 104; bar = 4 * bt; n = 32; p = Piece(n * bar, 113); C = [[38, 50, 57, 62, 65], [38, 50, 57, 62, 65], [43, 50, 55, 58, 62], [45, 52, 57, 61, 64]]; S = [69, 70, 73, 74, 76, 77, 79, 81]
    A = [(0, .5, 74), (.5, .5, 76), (1, 1, 77), (2, .5, 76), (2.5, .5, 74), (3, 1, 73), (4, .5, 74), (4.5, .5, 73), (5, 1, 70), (6, 1.8, 69)]; B = [(0, 1, 81), (1, .5, 79), (1.5, .5, 77), (2, 1, 79), (3, .5, 77), (3.5, .5, 76), (4, .5, 77), (4.5, .5, 76), (5, .5, 74), (5.5, .5, 73), (6, 1.8, 74)]
    for b in range(n):
        c = C[b % 4]; t = b * bar
        for q, i in ((0, 1), (.75, 3), (1.5, 4), (2, 2), (2.5, 3), (3.25, 4)): p.note('harp', c[i], t + q * bt, vol=.12 if q == 0 else .08, pan=-.3)
        p.note('bass', c[0], t, bt * 1.4, .13, 0, .05); p.note('bass', c[2] - 12, t + 2 * bt, bt * 1.2, .1, 0, .05)
        if b >= 2:
            for q, v in ((0, .19), (1.5, .1), (2.5, .13)): p.note('drum', 0, t + q * bt, vol=v, wet=.12)
            for q in (1, 2, 3, 3.5): p.note('tap', 0, t + q * bt, vol=.035, pan=.3)
            for q in range(4): p.note('shaker', 0, t + (q + .5) * bt, vol=.022, pan=.5, wet=.1)
        if b % 2 == 0 and b >= 4:
            for q, d, m in (B if b % 8 == 4 else A): p.note('kalimba' if (b // 8) % 2 else 'harp', m, t + q * bt, vol=.13, pan=.25, wet=.35); (b >= 16 and p.note('flute', m, t + q * bt, d * bt * .9, .03, -.1, .5))
    p.done('caravan', 6500, 1.6, .3)
for f in (meadow, tide, snow, drift, lantern, ember, title, prologue, voyage, awakening, caravan):
    if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f(); voice.cache_clear(); pad.cache_clear()
