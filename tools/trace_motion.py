"""Turns a traced clip (body joints + staff line per frame) into one clean, endless loop. Input: an .npz from the pose tracer. Writes motion/<move>.json."""
import sys, json, numpy as np
src, out, a, b, guess = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
z = np.load(src); P, S = z['P'][a:b, :, :2], z['S'][a:b]; t = np.arange(b - a)
mid = lambda i, j: (P[:, i] + P[:, j]) / 2
ang = np.arctan2(S[:, 3] - S[:, 1], S[:, 2] - S[:, 0]); ang = (ang + np.pi / 2) % np.pi - np.pi / 2; c = (S[:, :2] + S[:, 2:4]) / 2; good = (S[:, 4] > 25)
hand = lambda w, i, p: (P[:, i] + P[:, p]) / 2
tr = {'hip': mid(23, 24), 'neck': mid(11, 12), 'nose': P[:, 0], 'sA': P[:, 12], 'eA': P[:, 14], 'wA': P[:, 16], 'hA': hand(16, 20, 18), 'sB': P[:, 11], 'eB': P[:, 13], 'wB': P[:, 15], 'hB': hand(15, 19, 17), 'staff': c, 'dir': np.c_[np.cos(ang), np.sin(ang)]}
def fit(y, T, H, w):
    A = np.ones((len(t), 1 + 2 * H))
    for h in range(1, H + 1): A[:, 2 * h - 1], A[:, 2 * h] = np.cos(2 * np.pi * h * t / T), np.sin(2 * np.pi * h * t / T)
    w = w * np.isfinite(y).all(1); y = np.nan_to_num(y); ww = w.astype(float)
    for _ in range(12):                                   # robust: the odd wobble or lost frame is ignored
        q = np.linalg.lstsq(A * ww[:, None], y * ww[:, None], rcond=None)[0]; r = np.hypot(*(y - A @ q).T); s = np.median(r[w > 0]) + 1e-6; ww = w / (1 + (r / (2 * s)) ** 2)
    return q, np.median(r[w > 0])
best = min((sum(fit(tr[k], T, 3, np.ones(len(t)))[1] for k in ('wA', 'wB', 'eA', 'eB')), T) for T in np.arange(guess * .85, guess * 1.15, .25)); T = best[1]; print('period', T, 'frames; typical miss', round(best[0] / 4, 1), 'px')
N = 36; ph = np.arange(N) / N; res = {}
for k, y in tr.items():
    H = 4; q, m = fit(y, T, H, good.astype(float) if k in ('staff', 'dir') else np.ones(len(t))); A = np.ones((N, 1 + 2 * H))
    for h in range(1, H + 1): A[:, 2 * h - 1], A[:, 2 * h] = np.cos(2 * np.pi * h * ph), np.sin(2 * np.pi * h * ph)
    res[k] = (A @ q); print(k, 'miss', round(m, 2))
ln = lambda p, q: np.nanpercentile(np.hypot(*(tr[p] - tr[q]).T), 96)
json.dump({'secs': round(T / 29.97, 3), 'upper': [ln('sA', 'eA'), ln('sB', 'eB')], 'fore': [ln('eA', 'wA'), ln('eB', 'wB')], 'torso': float(np.median(np.hypot(*(tr['neck'] - tr['hip']).T))), 'tracks': {k: np.round(v, 3).tolist() for k, v in res.items()}}, open(out, 'w'))
