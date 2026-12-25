"""The in-game songs: upbeat and flowing. A soft beat, rolling plucks, and hand-written tunes that return. Uses the instruments in render_tracks.py.
Run: python3 tools/render_flow.py [name ...]"""
import sys, os, functools, numpy as np
want, sys.argv = sys.argv[1:], [sys.argv[0], '-']   # borrow the instruments without rendering the other pieces
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_tracks as R
from render_tracks import SR, T, hz, lp, hp, decay, voice, Piece
MAJOR, MINOR = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
@functools.lru_cache(None)
def snd(kind, m, d):
    if kind == 'pluck': return decay(m, 1.1, [(k, k ** -1.15, 3.2 + 1.5 * k) for k in range(1, 11)], .003)
    if kind == 'kick': t = T(.42); return np.sin(2 * np.pi * (50 * t + 5.5 * (1 - np.exp(-t * 34)))) * np.exp(-t * 9) * np.minimum(1, t / .002) * np.minimum(1, (.42 - t) / .05)
    if kind == 'clap': t = T(.3); n = np.random.default_rng(12).normal(0, 1, len(t)); return hp(lp(n, 5200), 900) * sum(np.exp(-np.maximum(0, t - o) * k) * (t >= o) * g for o, k, g in ((0, 160, .5), (.012, 160, .5), (.024, 20, .7)))
    if kind == 'hat': t = T(.09); return hp(np.random.default_rng(14).normal(0, 1, len(t)), 7000) * np.exp(-t * 62)
    if kind == 'sub': t = T(d); f = hz(m); return np.tanh(1.4 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t))) * np.minimum(1, t / .008) * np.exp(-t * 1.6) * np.minimum(1, (d - t) / .06)
    if kind in ('stringL', 'stringR'):
        t = T(d + .5); f = hz(m); s = kind == 'stringR'; x = sum(sum(k ** -1.55 * np.sin(2 * np.pi * f * 2 ** (c / 1200) * k * t + c * k + s) for k in range(1, 8)) for c in ((-7, 4) if s else (-4, 8))); return x * np.minimum(1, t / .16) * np.clip((d + .5 - t) / .5, 0, 1)
    return voice(kind, m, d)
class Flow(Piece):
    def __init__(s, secs, seed): super().__init__(secs, seed); s.p = np.zeros((2, s.N)); s.kicks = []
    def n(s, k, m, at, d=1., vol=.1, pan=0, wet=.3, loose=.005): s.put(snd(k, int(m), round(float(d), 3)), at + s.r.normal(0, loose), vol * s.r.uniform(.88, 1.06), pan, wet)
    def strings(s, ch, at, d, vol):
        for m in ch:
            for c, k in ((0, 'stringL'), (1, 'stringR')): i = int(at * SR); x = snd(k, m, round(d, 3)); n = min(len(x), s.N - i); s.p[c, i:i + n] += x[:n] * vol
    def kick(s, at, vol=.42): s.kicks.append(at); s.put(snd('kick', 0, 0), at, vol, 0, .02)
    def finish(s, name, top=9000, room=1.9):   # the strings breathe with the beat, which is what makes it flow
        g = np.ones(s.N); t = T(.42); dip = 1 - .55 * np.exp(-t * 8) * np.minimum(1, (.42 - t) / .1)
        for k in s.kicks: i = int(k * SR); n = min(len(dip), s.N - i); g[i:i + n] = np.minimum(g[i:i + n], dip[:n])
        s.d += s.p * g; s.w += s.p * g * .4; s.done(name, top, room, 1.2)
def chord(key, sc, deg, low=48):   # root, third, fifth, octave, tenth, voiced close to the middle of the keyboard
    d = lambda i: key + sc[i % 7] + 12 * (i // 7); r = d(deg)
    while r < low: r += 12
    while r >= low + 9: r -= 12
    base = r - d(deg); return [r, d(deg + 2) + base, d(deg + 4) + base, r + 12, d(deg + 2) + base + 12]
def song(name, bpm, key, sc, prog, A, B, lead, seed, groove='four', arp=(0, 2, 3, 4, 2, 3, 4, 3), arpv='pluck', second='flute', bars=(8, 16, 16, 8, 16, 8), swing=0., six=False):
    bt = 60 / bpm; e = bt / 3 if six else bt / 2; beats = 2 if six else 4; bar = beats * bt; total = sum(bars); p = Flow(total * bar, seed); edge = np.cumsum((0,) + bars); note = lambda i: key + 12 + sc[i % 7] + 12 * (i // 7); ph = len(prog)
    for b in range(total):
        sec = int(np.searchsorted(edge, b, 'right') - 1); full = sec in (2, 4); beat = sec in (1, 2, 4) or (sec == 0 and b >= edge[1] - 4); t = b * bar; c = chord(key, sc, prog[b % ph]); lift = b == edge[sec + 1] - 1 and sec in (0, 1, 3)
        p.strings(c[:4] if full else c[:3], t, bar, .020 if full else .015)
        steps = 6 if six else 8                        # rolling pattern, up an octave when the song opens out
        for k in range(steps * (1 if six else 2)):
            q = k * (e if six else e / 2) + (swing * e / 2 if k % 2 and not six else 0); i = arp[k % len(arp)]
            if six or full or k % 2 == 0 or k % 8 in (3, 7): p.n(arpv, c[i] + 12, t + q, vol=(.085 if k % 4 == 0 else .055) * (.62 if arpv == 'harp' else .85) * (1 if beat else .85), pan=-.45 + .9 * ((k * 3) % 8) / 7, wet=.4)
        root = c[0] - 12 if c[0] - 12 >= 33 else c[0]
        for q, d, o in (((0, .9, 0), (1, .55, 0), (5 / 3, .3, 12)) if six else ((0, .7, 0), (.75, .5, 0), (1.5, .7, 12), (2.5, .5, 0), (3, .4, 0), (3.5, .45, 7)) if groove != 'four' else ((0, .45, 0), (.5, .45, 12), (1.5, .45, 0), (2, .45, 0), (2.5, .45, 12), (3.5, .45, 7))):
            if beat or q == 0: p.n('sub', root + o, t + q * bt, d * bt if beat else bar * .9, .21 if o == 0 else .14, 0, .03, .002)
        if beat:
            for q in ((0, 1) if six else (0, 1, 2, 3) if groove == 'four' else (0, 1.5, 2.5)): p.kick(t + q * bt, .52 if q in (0, 2) else .44)
            for q in ((1,) if six else (1, 3)): p.n('clap', 0, t + q * bt, vol=.26 if full else .18, pan=.08, wet=.35)
            for k in range(6 if six else 8):
                off = k % 3 == 2 if six else k % 2; p.n('hat', 0, t + k * e + (swing * e if off and not six else 0), vol=.15 if off else .06, pan=.35, wet=.08)
            if full:
                for k in range(steps * (1 if six else 2)): p.n('shaker', 0, t + k * (e if six else e / 2), vol=.13 if k % (3 if six else 4) == 2 else .065, pan=-.4, wet=.08)
        if lift:
            for k in range(4): p.n('drum', 0, t + bar - (4 - k) * bt / 4, vol=.09 + .035 * k, wet=.25)
        if b == edge[sec] and sec in (1, 2, 4): p.n('bell', c[2] + 24, t, vol=.09, pan=.3, wet=.8)
        if b % ph == 0 and sec > 0:                    # the tune
            turn = (b - edge[sec]) // ph; unit = e if six else bt; tune = (B if turn % 4 in (2, 3) else A) if full else A
            if sec == 5 and turn: continue
            for q, d, i in tune:
                v = lead if sec != 3 else second; p.n(v, note(i), t + q * unit, d * unit * .96, (.076 if v in ('flute', 'horn') else .125 if v in ('harp', 'keys') else .15) * (1 if full else .88), .12, .45)
                if full: p.n(second if second != lead else 'harp', note(i) + (0 if second in ('flute', 'horn') else 12), t + q * unit, d * unit * .9, .034 if second in ('flute', 'horn') else .06, -.2, .5)
                if full and turn % 4 == 3: p.n('felt', note(i - 2), t + q * unit, d * unit, .07, -.3, .4)   # a second voice joins in below
    p.finish(name); snd.cache_clear()
SONGS = {
 'riverrun': lambda: song('riverrun', 112, 50, MAJOR, [0, 4, 5, 3],      # D major, wide open
    [(0, .75, 4), (.75, .75, 2), (1.5, 1, 4), (2.5, .5, 5), (3, 1, 7), (4, 1.5, 6), (5.5, .5, 5), (6, 1.5, 4), (7.5, .5, 2), (8, .75, 5), (8.75, .75, 4), (9.5, 1, 2), (10.5, .5, 4), (11, 1, 5), (12, 1.5, 3), (13.5, .5, 2), (14, 1.8, 0)],
    [(0, 1, 7), (1, .5, 8), (1.5, 1.5, 9), (3, .5, 8), (3.5, .5, 7), (4, 1.5, 8), (5.5, .5, 6), (6, 1.8, 4), (8, 1, 7), (9, .5, 8), (9.5, 1.5, 9), (11, 1, 11), (12, 1.5, 10), (13.5, .5, 9), (14, 1.8, 7)], 'flute', 201, second='kalimba'),
 'spinfire': lambda: song('spinfire', 118, 52, MINOR, [0, 5, 2, 6],      # E minor, bright and driving
    [(0, .5, 4), (.5, .5, 4), (1, .5, 3), (1.5, .75, 4), (2.5, 1.4, 7), (4, .5, 5), (4.5, .5, 5), (5, .5, 4), (5.5, .75, 5), (6.5, 1.4, 7), (8, .5, 6), (8.5, .5, 6), (9, .5, 4), (9.5, .75, 6), (10.5, 1, 8), (11.5, .5, 9), (12, 1.5, 8), (13.5, .5, 6), (14, 1.8, 3)],
    [(0, 1.5, 9), (1.5, 1.5, 8), (3, 1, 7), (4, 1.5, 9), (5.5, 1.5, 7), (7, 1, 5), (8, 1.5, 8), (9.5, 1.5, 6), (11, 1, 4), (12, 1.5, 6), (13.5, .5, 8), (14, 1.8, 8)], 'harp', 211, arp=(0, 3, 2, 4, 3, 2, 4, 3), second='flute'),
 'islehop': lambda: song('islehop', 106, 53, MAJOR, [0, 5, 3, 4],        # F major, sunny three-three-two
    [(0, .6, 4), (.75, .6, 5), (1.5, 1.2, 7), (3, .5, 5), (3.5, .5, 4), (4, .6, 2), (4.75, .6, 4), (5.5, 1.8, 5), (8, .6, 5), (8.75, .6, 7), (9.5, 1.2, 8), (11, .5, 7), (11.5, .5, 5), (12, .6, 4), (12.75, .6, 4), (13.5, 1.8, 1)],
    [(0, 1.3, 9), (1.5, .5, 8), (2, 1.6, 7), (4, 1.3, 9), (5.5, .5, 7), (6, 1.6, 5), (8, 1.3, 10), (9.5, .5, 9), (10, 1.6, 7), (12, .7, 8), (12.75, .7, 6), (13.5, 1.8, 8)], 'kalimba', 223, groove='tres', arp=(2, 3, 4, 2, 3, 4, 3, 4), arpv='marimba', second='flute', swing=.08),
 'windborne': lambda: song('windborne', 104, 55, MAJOR, [0, 3, 5, 4],    # G major in a skipping six
    [(0, 2, 4), (2, 1, 5), (3, 2, 7), (5, 1, 5), (6, 2, 5), (8, 1, 4), (9, 3, 3), (12, 2, 2), (14, 1, 4), (15, 2, 5), (17, 1, 7), (18, 2, 8), (20, 1, 6), (21, 2.8, 4)],
    [(0, 3, 9), (3, 2, 8), (5, 1, 7), (6, 3, 10), (9, 2, 9), (11, 1, 7), (12, 3, 9), (15, 2, 7), (17, 1, 5), (18, 2, 6), (20, 1, 7), (21, 2.8, 8)], 'flute', 227, six=True, arp=(0, 2, 3, 4, 3, 2), arpv='harp', second='harp', bars=(16, 24, 32, 16, 32, 16)),
 'skylineflow': lambda: song('skylineflow', 110, 45, MAJOR, [5, 3, 0, 4],   # A major, glassy and gliding
    [(0, 1, 2), (1, .5, 4), (1.5, 1.8, 5), (3.5, .5, 4), (4, 1, 5), (5, .5, 4), (5.5, 1.8, 3), (7.5, .5, 2), (8, 1.5, 4), (9.5, .5, 5), (10, 1.5, 7), (11.5, .5, 8), (12, 1.5, 8), (13.5, .5, 7), (14, 1.8, 6)],
    [(0, .75, 9), (.75, .75, 7), (1.5, 1, 9), (2.5, 1.4, 7), (4, .75, 10), (4.75, .75, 9), (5.5, 1, 7), (6.5, 1.4, 5), (8, .75, 9), (8.75, .75, 8), (9.5, 1, 7), (10.5, 1.4, 4), (12, 1.5, 6), (13.5, .5, 7), (14, 1.8, 8)], 'keys', 229, arp=(3, 2, 4, 3, 2, 4, 3, 4), second='kalimba'),
 # two easier ones, for the Easy groove list
 'duskroad': lambda: song('duskroad', 86, 50, MINOR, [0, 2, 6, 5],      # D minor, warm and swinging
    [(.5, .5, 4), (1, .75, 4), (2, .5, 3), (2.5, 1.4, 2), (4.5, .5, 4), (5, .75, 6), (6, .5, 4), (6.5, 1.4, 2), (8.5, .5, 3), (9, .75, 6), (10, .5, 4), (10.5, 1.4, 3), (12.5, .5, 2), (13, .75, 2), (14, 1.8, 0)],
    [(0, 1.5, 7), (2, .5, 8), (2.5, 1.4, 9), (4, 1.5, 8), (6, .5, 6), (6.5, 1.4, 4), (8, 1.5, 6), (10, .5, 8), (10.5, 1.4, 10), (12, 1.5, 9), (13.5, .5, 8), (14, 1.8, 7)], 'keys', 233, groove='tres', second='felt', swing=.28, bars=(4, 12, 16, 8, 12, 4)),
 'lazytide': lambda: song('lazytide', 90, 48, MAJOR, [0, 3, 0, 4],      # C major, an easy float downstream
    [(0, 1.4, 4), (1.5, .5, 5), (2, 1.6, 7), (4, 1.4, 5), (5.5, .5, 4), (6, 1.6, 3), (8, 1.4, 2), (9.5, .5, 4), (10, 1.6, 7), (12, 1.4, 6), (13.5, .5, 5), (14, 1.8, 4)],
    [(0, 1.4, 9), (1.5, .5, 8), (2, 1.6, 7), (4, 1.4, 10), (5.5, .5, 9), (6, 1.6, 7), (8, 1.4, 9), (9.5, .5, 11), (10, 1.6, 9), (12, 1.4, 8), (13.5, .5, 7), (14, 1.8, 6)], 'kalimba', 239, groove='tres', arp=(0, 2, 4, 3, 2, 4, 3, 2), arpv='harp', second='flute', swing=.14, bars=(4, 12, 16, 8, 12, 4))}
for k in want or SONGS: SONGS[k]()
