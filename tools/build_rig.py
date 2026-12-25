"""Cuts each arms-out painting (art-src/pose-*.jpg) into a body and two straightened arms, and fits every traced move in motion/ to that
character, keeping the staff in touch with the same parts of the arms. Writes assets/rig-<char>.webp and js/rigs.js."""
import os, json, glob, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'; Z = .5; X0, X1, Y0, Y1 = 770, 1806, 60, 1430   # body window in the painting
M = lambda p: [(2576 - x, y) for x, y in p]
C = {
 'ranger': dict(sh=(1168, 408), el=(985, 415), wr=(835, 412), tip=(768, 285), hip=665, neck=345, foot=1340, H=88, arm=[(700, 230), (850, 230), (980, 350), (1062, 326), (1118, 340), (1140, 372), (1172, 425), (1166, 463), (1060, 466), (980, 474), (700, 450)]),
 'monk': dict(sh=(1128, 412), el=(905, 420), wr=(745, 378), tip=(582, 352), hip=690, neck=330, foot=1330, H=92, arm=[(540, 240), (760, 240), (900, 335), (1080, 342), (1090, 346), (1102, 400), (1118, 460), (1128, 512), (1060, 512), (900, 500), (820, 525), (740, 525), (540, 430)]),
 'tinker': dict(sh=(1172, 425), el=(935, 428), wr=(800, 410), tip=(645, 384), hip=700, neck=345, foot=1350, H=92, arm=[(600, 290), (790, 290), (920, 362), (1062, 350), (1140, 328), (1166, 372), (1168, 440), (1146, 512), (1060, 500), (900, 498), (850, 525), (790, 525), (600, 440)]),
}
def line(pts, r=26, step=2.0):   # walk along bones with rounded joints; returns position, direction and share of the way along
    p = np.array(pts, float); d = np.diff(p, axis=0); L = np.hypot(*d.T); a = np.unwrap(np.arctan2(d[:, 1], d[:, 0])); cum = np.r_[0, np.cumsum(L)]; s = np.arange(0, cum[-1], step); q = np.interp(s, [-1e4] + [v for c in cum[1:-1] for v in (c - r, c + r)] + [1e4], [a[0]] + [v for i in range(len(a) - 1) for v in (a[i], a[i + 1])] + [a[-1]])
    return s, np.cumsum(np.c_[np.cos(q), np.sin(q)], axis=0) * step + p[0], q, cum
def key(im):
    f = im.astype(np.float32); k = f[..., 1] - np.maximum(f[..., 0], f[..., 2]); a = 1 - np.clip((k - 55) / 120, 0, 1); a = np.clip((cv2.GaussianBlur(a, (0, 0), .8) - .25) / .7, 0, 1); near = cv2.dilate((a < .5).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    lim = np.maximum(f[..., 0], f[..., 2]) + np.where(near, 6, 60); f[..., 1] = np.minimum(f[..., 1], lim); return np.dstack([f, a * 255])
rigs = {}
for n, c in C.items():
    im = key(cv2.imread(R + f'art-src/pose-{n}.jpg')); im[..., :3] *= im[..., 3:] / 255; body = im.copy(); arms = []
    for side in (0, 1):
        f = (lambda p: p) if side == 0 else (lambda p: (2576 - p[0], p[1])); poly = [f(p) for p in c['arm']]; m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(poly)], 255); m = cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32)[..., None] / 255
        # the arm keeps a little of the shoulder beyond its cut, fading out, so the joint never shows a gap
        cx = f(c['sh'])[0]; reach = np.clip(1 - ((np.arange(2576) - cx) * (1 if side == 0 else -1) - 2) / 34, 0, 1)[None, :, None] * ((np.arange(1449) > c['sh'][1] - 74) & (np.arange(1449) < c['sh'][1] + 62))[:, None, None]; root = np.abs(np.arange(2576) - cx)[None, :, None] < 60
        keep = np.maximum(m, np.where(root, reach, 0)); arm = im * keep; body *= 1 - m
        s, pos, q, cum = line([f(c[k]) for k in ('sh', 'el', 'wr', 'tip')], 30, 2.0); s0 = np.arange(-40, 0, 2.0); pos = np.r_[pos[0] + s0[:, None] * np.array([np.cos(q[0]), np.sin(q[0])]), pos]; q = np.r_[np.full(len(s0), q[0]), q]; extra = np.arange(2, 28, 2.0); pos = np.r_[pos, pos[-1] + extra[:, None] * np.array([np.cos(q[-1]), np.sin(q[-1])])]; q = np.r_[q, np.full(len(extra), q[-1])]
        v = np.arange(-c['H'], c['H'], 2.0); sg = -1 if side == 0 else 1; nx, ny = -np.sin(q) * sg, np.cos(q) * sg; mx = pos[:, 0] + nx * v[:, None]; my = pos[:, 1] + ny * v[:, None]
        arms.append((cv2.remap(cv2.GaussianBlur(arm, (0, 0), .8), mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR), [float(x) for x in cum]))
    if n == 'ranger':   # the top of the cape, hidden behind her arms until now
        for g in (lambda p: p, lambda p: (2576 - p[0], p[1])):
            pm = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(pm, [np.int32([g(p) for p in [(1064, 470), (1078, 420), (1105, 375), (1140, 352), (1200, 360), (1200, 470)]])], 255); w = cv2.GaussianBlur(pm, (0, 0), 1.2)[..., None] / 255.; shade = np.dstack([np.full(pm.shape, v, np.float32) for v in (46, 58, 48, 255)]); body = body + shade * w * (1 - body[..., 3:] / 255)
    b = cv2.resize(body[Y0:Y1, X0:X1], None, fx=Z, fy=Z, interpolation=cv2.INTER_AREA); ah, aw = arms[0][0].shape[:2]; H = max(b.shape[0], 2 * ah + 8); W = b.shape[1] + 8 + max(a[0].shape[1] for a in arms); at = np.zeros((H, W, 4), np.float32); at[:b.shape[0], :b.shape[1]] = b; ax = b.shape[1] + 8
    for i, (a, _) in enumerate(arms): at[i * (ah + 8):i * (ah + 8) + ah, ax:ax + a.shape[1]] = a
    at[..., :3] /= np.maximum(at[..., 3:] / 255, 1 / 255); cv2.imwrite(R + f'assets/rig-{n}.webp', at.clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    T = lambda p: [(p[0] - X0) * Z, (p[1] - Y0) * Z]; sh = [T(c['sh']), T((2576 - c['sh'][0], c['sh'][1]))]; hip, neck, foot = [(c[k] - Y0) * Z for k in ('hip', 'neck', 'foot')]; bone = np.diff(arms[0][1]) * Z
    rig = dict(body=[b.shape[1], b.shape[0]], arms=[[ax, i * (ah + 8), a.shape[1], ah] for i, (a, _) in enumerate(arms)], root=20, joints=[round(x * Z, 1) for x in arms[0][1]], sh=sh, hip=hip, neck=neck, foot=foot, moves={})
    for mf in sorted(glob.glob(R + 'motion/*.json')):
        m = json.load(open(mf)); t = {k: np.array(v) for k, v in m['tracks'].items()}; N = len(t['hip']); k = (hip - neck) / m['torso']; mean = t['hip'].mean(0); mid = b.shape[1] / 2; fr = []; U = max(m['upper']); Fo = max(m['fore'])
        for i in range(N):
            hd = (t['hip'][i] - mean) * k; hd[1] = np.clip(hd[1], -14, 16); tv = t['neck'][i] - t['hip'][i]; lean = -tv[0] / tv[1] * -1; lean = float(np.clip(tv[0] / -tv[1], -.3, .3)); nod = float(np.clip((t['nose'][i] - t['neck'][i])[0] / 40, -.4, .4) * .35)
            warp = lambda p: np.array([p[0] + hd[0] + lean * (hip - p[1]), p[1] + hd[1]]); J = []; src = []
            for a, side in enumerate('AB'):
                S, E, W_, Hh = [t[q + side][i] for q in 'sewh']; p = warp(sh[a]); js = [p]
                for v, L, mx in ((E - S, bone[0], U), (W_ - E, bone[1], Fo), (Hh - W_, bone[2], None)):
                    l = np.hypot(*v); rr = np.clip(l / mx, .34, 1) if mx else .92; p = p + v / l * L * rr; js.append(p)
                J.append(js); src += [S, E, W_, (E + W_) / 2]; 
            tgt = [q for js in J for q in (js[0], js[1], js[2], (js[1] + js[2]) / 2)]
            d = t['dir'][i] / np.hypot(*t['dir'][i]); nrm = np.array([-d[1], d[0]]); sc = t['staff'][i]; A_, B_, w_ = [], [], []
            for p, q in zip(src, tgt):      # keep each arm point as far from the staff as it really was, the touching ones above all
                off = (p - sc) @ nrm; al = (p - sc) @ d; w = np.exp(-(off / 24) ** 2) + .02; A_.append([1, al * k]); B_.append((q - warp([mid, neck])) @ nrm - off * k); w_.append(w)
            A_, B_, w_ = map(np.array, (A_, B_, w_)); G = (A_ * w_[:, None]).T @ A_ + np.diag([0, 9000.]); o, tilt = np.linalg.solve(G, (A_ * w_[:, None]).T @ B_); tilt = float(np.clip(tilt, -.25, .25)); along = np.average([(q - warp([mid, neck])) @ d - (p - sc) @ d * k for p, q in zip(src, tgt)], weights=w_)
            cc = warp([mid, neck]) + nrm * o + d * along; fr.append([hd[0], hd[1], lean, nod] + [v for js in J for q in js[1:] for v in q] + [cc[0], cc[1], np.arctan2(d[1], d[0]) + tilt])
        fr = np.array(fr); f2 = np.fft.rfft(fr, axis=0); f2[7:] = 0; fr = np.fft.irfft(f2, N, axis=0)      # one last smoothing, still a perfect loop
        rig['moves'][os.path.basename(mf)[:-5]] = dict(secs=m['secs'], staff=round(387 * k, 1), frames=[[round(float(v), 3 if j in (2, 3, 18) else 1) for j, v in enumerate(r)] for r in fr])
    rigs[n] = rig; print(n, at.shape, 'scale', round(k, 2))
open(R + 'js/rigs.js', 'w').write('// Generated by tools/build_rig.py.\nconst RIGS = ' + json.dumps(rigs, separators=(',', ':')) + ';\n')
