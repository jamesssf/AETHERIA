"""Cyclone Plateau: a funnel that truly turns (its painted surface is unrolled, then wrapped back on at each angle), the wheeling ring of
cloud above it, wisps of snow for its foot, and fluttering prayer flags. Run once on the untouched painting (art-src/bio-cyclone-plateau.jpg)."""
import os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/assets/'; F = np.float32; G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
im = cv2.imread(R + '/art-src/bio-cyclone-plateau.jpg').astype(F); H, W = im.shape[:2]
def out(n, col, a, q=86): cv2.imwrite(A + n + '.webp', np.dstack([col, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
def sheet(n, frames, cols):
    h, w = frames[0].shape[:2]; rows = -(-len(frames) // cols); s = np.zeros((h * rows, w * cols, 4), np.uint8)
    for i, f in enumerate(frames): s[(i // cols) * h:(i // cols + 1) * h, (i % cols) * w:(i % cols + 1) * w] = f
    cv2.imwrite(A + n + '.webp', s, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(n, s.shape)
# ---- the funnel
E = np.array([(195, 1262, 1712), (250, 1238, 1704), (290, 1246, 1696), (330, 1264, 1680), (370, 1300, 1652), (410, 1316, 1628), (450, 1324, 1606), (480, 1332, 1592), (520, 1318, 1582), (560, 1292, 1588), (600, 1268, 1606), (650, 1236, 1640), (690, 1210, 1670)], F)
Y0, Y1, X0, X1 = 200, 690, 1190, 1730; ys = np.arange(Y0, Y1).astype(F); L = G(np.interp(ys, E[:, 0], E[:, 1]).astype(F)[:, None], 9)[:, 0]; Rr = G(np.interp(ys, E[:, 0], E[:, 2]).astype(F)[:, None], 9)[:, 0]; cx, rad = (L + Rr) / 2, (Rr - L) / 2
P, FADE = 120, 28; N = P * 5; ang = np.arange(N + FADE * 5) / 5 - (P + FADE) / 2            # degrees across the visible front
mx = (cx[:, None] + rad[:, None] * np.sin(np.radians(ang))[None]).astype(F); my = np.repeat(ys[:, None], len(ang), 1).astype(F); tex = cv2.remap(im, mx, my, cv2.INTER_CUBIC)
shade = np.dstack([cv2.GaussianBlur(tex[..., c], (0, 0), sigmaX=95, sigmaY=26) for c in range(3)]); flat = tex / np.maximum(shade, 1)          # keep streaks, set the light and shadow side apart
f = FADE * 5; k = np.linspace(0, 1, f, dtype=F)[None, :, None]; loop = flat[:, :N].copy(); loop[:, :f] = flat[:, N:N + f] * (1 - k) + flat[:, :f] * k   # ends meet: the pattern repeats three times around
xs = np.arange(X0, X1).astype(F); u = (xs[None] - cx[:, None]) / rad[:, None]; th = np.degrees(np.arcsin(np.clip(u, -1, 1))); sx = np.clip((th + (P + FADE) / 2) * 5, 0, shade.shape[1] - 1).astype(F); sy = np.repeat(np.arange(len(ys))[:, None], len(xs), 1).astype(F)
light = cv2.remap(shade, sx, sy, cv2.INTER_LINEAR); al = np.clip((1 - np.abs(u)) / .16, 0, 1) ** .8 * np.clip((ys - Y0) / 46, 0, 1)[:, None] * np.clip((Y1 - 14 - ys) / 90, 0, 1)[:, None]; al = G(al.astype(F), 1.2)
frames = []; NF = 30
wide = np.hstack([loop, loop, loop])
for q in range(NF):
    a = (th - q / NF * P) % P; b = cv2.remap(wide, (a * 5 + N).astype(F), sy, cv2.INTER_LINEAR); c = light * (1 + (b - 1) * 1.18)
    g = np.dstack([c, al * 255]); frames.append(cv2.resize(g, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA).clip(0, 255).round().astype(np.uint8))
sheet('fx-funnel', frames, 6)
# ---- the ring of cloud above, flattened to a circle; the part hidden by the funnel borrows from the opposite side
M = 760; v, h = np.mgrid[-1:1:M * 1j, -1:1:M * 1j].astype(F); C = (1486, 212, 610, 152)
flatd = cv2.remap(im, (C[0] + h * C[2]).astype(F), (C[1] + v * C[3]).astype(F), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); opp = flatd[::-1, ::-1]; r = np.hypot(h, v); t = np.degrees(np.arctan2(v, h))
w = np.clip((np.minimum(t - 28, 152 - t)) / 22, 0, 1)[..., None] * np.clip((.92 - r) / .2, 0, 1)[..., None]; d = flatd * (1 - w) + opp * w; low = G(d, 95); mean = G(im[60:360, 900:2080].mean(axis=(0, 1))[None, None].repeat(3, 0).repeat(3, 1).astype(F), 1)[0, 0]
d = mean + (d - low) * 1.25 + (low - mean) * .35; out('fx-vortex', d, np.clip((1 - r) / .3, 0, 1) ** 1.2 * np.clip((r - .2) / .16, 0, 1))
# ---- wisps thrown up around the foot, and torn cloud
val = im.mean(axis=2); dd = val - G(val, 26)
def wisp(n, x0, y0, x1, y1, k=24, tint=(246, 232, 236)):
    yy, xx = np.mgrid[-1:1:(y1 - y0) * 1j, -1:1:(x1 - x0) * 1j].astype(F); fe = np.clip((1 - (np.abs(xx) ** 3 + np.abs(yy) ** 3) ** (1 / 3)) / .4, 0, 1); a = G((np.clip((G(dd, 2.2)[y0:y1, x0:x1] - 1) / k, 0, 1) * fe).astype(F), 2.5) * .8; out(n, im[y0:y1, x0:x1] * .4 + np.array(tint, F) * .6, a)
wisp('fx-wisp1', 1060, 540, 1300, 690); wisp('fx-wisp2', 1560, 520, 1780, 690); wisp('fx-wisp3', 1170, 370, 1450, 500, 18); wisp('fx-wisp4', 900, 130, 1260, 300, 18, (226, 206, 220))
# ---- prayer flags
hsv = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2HSV); band = np.zeros((H, W), np.uint8)
cv2.fillPoly(band, [np.int32([(0, 740), (300, 750), (500, 785), (740, 860), (1080, 945), (1440, 950), (1760, 880), (2010, 800), (2230, 760), (2400, 770), (2400, 850), (2230, 830), (2010, 880), (1800, 960), (1440, 1050), (1080, 1050), (740, 975), (500, 860), (300, 840), (0, 810)])], 255)
sat = ((hsv[..., 1] > 88) & (band > 0)).astype(np.uint8); sat = cv2.morphologyEx(sat, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); sat = cv2.morphologyEx(sat, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lab, st, ce = cv2.connectedComponentsWithStats(sat)
flags = [i for i in range(1, n) if 90 < st[i, 4] < 1500 and 9 < st[i, 2] < 46 and 10 < st[i, 3] < 46]; print('flags', len(flags))
mask = np.isin(lab, flags).astype(np.uint8) * 255; grown = cv2.dilate(mask, np.ones((5, 5), np.uint8)); clean = cv2.inpaint(im.astype(np.uint8), cv2.dilate(mask, np.ones((7, 7), np.uint8)), 5, cv2.INPAINT_TELEA).astype(F)
fy0, fy1 = 735, 1065; src = np.dstack([im, G(cv2.dilate(mask, np.ones((3, 3), np.uint8)).astype(F), .8)]); pre = src.copy(); pre[..., :3] *= pre[..., 3:] / 255; fr = []; rng = np.random.default_rng(4); ph = rng.uniform(0, 6.28, n)
top = np.zeros((H, W), F); pid = np.zeros((H, W), F); hh = np.ones((H, W), F)
for i in flags: x, y, w0, h0 = st[i, :4]; s = np.s_[max(0, y - 4):y + h0 + 14, max(0, x - 9):x + w0 + 12]; top[s] = y; pid[s] = ph[i]; hh[s] = h0
yy, xx = np.mgrid[0:H, 0:W].astype(F); dep = np.clip((yy - top) / hh, 0, 1.4) * (top > 0)
for q in range(12):
    T = q / 12 * 2 * np.pi; dx = dep * (2.5 + 4.6 * np.sin(T + pid - dep * 2.6)) + dep * 1.5 * np.sin(2 * T + pid * 1.7); dy = -dep ** 2 * (1.5 + 2.6 * np.sin(T + pid - .9))
    g = cv2.remap(pre, xx - dx, yy - dy, cv2.INTER_LINEAR)[fy0:fy1]; g = cv2.resize(g, (1600, 220), interpolation=cv2.INTER_AREA); g[..., :3] = g[..., :3] / np.maximum(g[..., 3:] / 255, .01); fr.append(g.clip(0, 255).round().astype(np.uint8))
sheet('fx-flags', fr, 1); cv2.imwrite(A + 'bio-cyclone-plateau.jpg', clean.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
