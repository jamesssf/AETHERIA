"""Builds extra art out of the hand-made paintings: missing scenes, day/night variants of look-alike
areas, and moving pieces (windmill sails, whirlpools, floating rocks). Originals stay in art-src/.
Run:  python3 tools/compose_art.py && python3 tools/build_assets.py"""
import os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/assets/'; SRC = R + '/art-src/'
rd = lambda p: cv2.imread(p, cv2.IMREAD_UNCHANGED)
def jpg(n, im): cv2.imwrite(A + n + '.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
def png(n, im): cv2.imwrite(A + n + '.png', im)
H, W = 1350, 2400
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def grade(im, top, bottom, sat=1.0, gamma=1.0):
    """Relight: multiply by a top-to-bottom BGR gradient, then adjust saturation and gamma."""
    f = (im / 255.0).astype(np.float32) ** gamma
    t = np.linspace(0, 1, im.shape[0], dtype=np.float32)[:, None, None]
    f *= np.array(top, np.float32) * (1 - t) + np.array(bottom, np.float32) * t
    g = f.mean(axis=2, keepdims=True); f = g + (f - g) * sat
    return np.clip(f * 255, 0, 255).astype(np.uint8)
def glow(im, x, y, r, bgr, k):
    m = np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r)))[..., None] * k
    f = im / 255.0; f = 1 - (1 - f) * (1 - m * np.array(bgr, np.float32))
    return np.clip(f * 255, 0, 255).astype(np.uint8)
def paste(bg, sp, cx, base, h, tint=(1, 1, 1), shadow=0.5):
    s = h / sp.shape[0]; sp = cv2.resize(sp, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    x0, y0 = int(cx - sp.shape[1] / 2), int(base - h)
    if shadow:
        m = np.exp(-(((xx - cx) / (sp.shape[1] * .42)) ** 2 + ((yy - base + 6) / (h * .035)) ** 2))[..., None] * shadow
        bg = (bg * (1 - m)).astype(np.uint8)
    a = sp[..., 3:].astype(np.float32) / 255; reg = bg[y0:y0 + sp.shape[0], x0:x0 + sp.shape[1]]
    reg[:] = np.clip(reg * (1 - a) + sp[..., :3] * np.array(tint) * a, 0, 255)
    return bg

# ---- windmills: cut the sails off, fill in what was behind them ----
def cut_sails(im, hub, polys, hub_r, R0):
    ss = 4; m = np.zeros((im.shape[0], im.shape[1]), np.uint8)
    x0, y0 = hub[0] - R0, hub[1] - R0
    big = np.zeros((R0 * 2 * ss, R0 * 2 * ss), np.uint8)
    for p in polys: cv2.fillPoly(big, [np.int32([((x - x0) * ss, (y - y0) * ss) for x, y in p])], 255)
    cv2.circle(big, (R0 * ss, R0 * ss), hub_r * ss, 255, -1)
    a = cv2.resize(big, (R0 * 2, R0 * 2), interpolation=cv2.INTER_AREA)
    sp = np.dstack([im[y0:y0 + 2 * R0, x0:x0 + 2 * R0], a])
    m[y0:y0 + 2 * R0, x0:x0 + 2 * R0] = (a > 0) * 255
    return cv2.resize(sp, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC), cv2.dilate(m, np.ones((9, 9)))
def heal(im, m, bodies):
    """Fill the sail holes in two passes so tower colour never bleeds into sky, or sky into tower."""
    body = np.zeros(m.shape, np.uint8)
    for q in bodies: cv2.fillPoly(body, [np.int32(q)], 255)
    sky = cv2.inpaint(im, cv2.bitwise_or(m, cv2.dilate(body, np.ones((7, 7)))), 5, cv2.INPAINT_TELEA)
    near = cv2.dilate(body, np.ones((61, 61)))
    inn = cv2.inpaint(im, cv2.bitwise_or(m, cv2.bitwise_and(near, cv2.bitwise_not(cv2.erode(body, np.ones((5, 5)))))), 5, cv2.INPAINT_TELEA)
    n = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 3.2, m.shape), (0, 0), .8)[..., None] * 1.6   # paper grain
    ba = cv2.GaussianBlur(body, (0, 0), .9)[..., None] / 255.0
    fill = sky * (1 - ba) + inn * ba
    line = cv2.GaussianBlur(cv2.morphologyEx(body, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)), (0, 0), .7)[..., None] / 255.0  # ink outline
    fill = fill * (1 - line * .75) + np.array([38, 52, 72]) * line * .75
    return np.where(m[..., None] > 0, np.clip(fill + n, 0, 255), im).astype(np.uint8)
wm = rd(SRC + 'bio-windmill-meadows.jpg')
sp, m = cut_sails(wm, (906, 299), [
    [(793, 209), (822, 185), (899, 262), (891, 276), (909, 296), (901, 303)],
    [(976, 189), (984, 192), (1003, 215), (934, 296), (923, 285), (911, 303), (902, 296), (915, 272)],
    [(902, 299), (911, 307), (829, 411), (820, 410), (800, 387), (876, 309), (889, 321)],
    [(904, 303), (906, 296), (931, 311), (1009, 381), (1001, 388), (987, 409), (912, 333), (927, 322)]], 9, 150)
png('fx-sails', sp)
for q in ([(510, 256), (525, 250), (557, 283), (561, 296), (552, 303)], [(588, 250), (603, 260), (575, 296), (559, 301), (554, 293)],
          [(552, 293), (562, 302), (524, 345), (508, 331)], [(553, 296), (560, 292), (605, 328), (596, 341), (555, 306)],
          [(649, 297), (658, 293), (680, 316), (682, 326), (675, 329)], [(698, 295), (707, 303), (688, 325), (679, 329), (676, 321)],
          [(675, 319), (683, 328), (657, 353), (648, 353)], [(676, 325), (682, 320), (711, 351), (704, 356)],
          [(1098, 316), (1107, 309), (1136, 338), (1141, 351), (1132, 358)], [(1163, 312), (1174, 322), (1148, 350), (1138, 357), (1133, 349)],
          [(1131, 348), (1141, 357), (1110, 394), (1099, 384)], [(1132, 352), (1139, 347), (1174, 382), (1166, 394), (1134, 361)],
          [(1914, 238), (1931, 215), (1980, 263), (1972, 276), (1990, 283), (1982, 291)], [(2036, 202), (2058, 220), (2009, 276), (1998, 272), (1986, 290), (1976, 282)],
          [(1976, 280), (1991, 288), (1937, 364), (1916, 349), (1966, 290)], [(1985, 275), (2062, 334), (2047, 352), (1992, 308), (2000, 298), (1980, 288)]):
    cv2.fillPoly(m, [np.int32(q)], 255)
jpg('bio-windmill-meadows', heal(wm, cv2.dilate(m, np.ones((3, 3))), [
    [(819, 316), (830, 285), (850, 271), (880, 268), (897, 263), (912, 278), (921, 304), (918, 320), (922, 345), (941, 428), (810, 428), (829, 322)],
    [(533, 302), (540, 288), (557, 281), (568, 296), (568, 300), (574, 352), (541, 352), (542, 303)],
    [(663, 330), (668, 320), (680, 315), (688, 328), (691, 368), (667, 368)],
    [(1110, 357), (1116, 344), (1133, 338), (1147, 350), (1150, 412), (1112, 412)],
    [(1967, 296), (1978, 270), (1992, 258), (2012, 264), (2027, 280), (2037, 297), (2031, 300), (2036, 352), (2022, 400), (1960, 400), (1970, 300)]]))
pc = rd(SRC + 'bio-propeller-cliffs.jpg')
sp, m = cut_sails(pc, (969, 351), [
    [(863, 235), (871, 227), (895, 209), (967, 313), (959, 323), (973, 346), (963, 354)],
    [(1034, 239), (1042, 242), (1059, 266), (998, 351), (985, 337), (974, 356), (963, 349), (977, 324)],
    [(963, 351), (974, 358), (896, 481), (886, 477), (867, 450), (936, 365), (950, 374)],
    [(966, 354), (972, 347), (998, 369), (1069, 461), (1061, 467), (1046, 488), (973, 394), (987, 383)]], 11, 156)
for q in ([(399, 360), (413, 348), (449, 392), (460, 408), (452, 414)], [(486, 353), (497, 367), (466, 409), (452, 413), (449, 405)],
          [(448, 404), (459, 413), (415, 471), (403, 456)], [(450, 412), (457, 405), (502, 457), (491, 471), (455, 428)],
          [(1377, 435), (1387, 426), (1410, 458), (1415, 474), (1406, 478)], [(1434, 432), (1443, 443), (1422, 474), (1410, 480), (1407, 470)],
          [(1405, 470), (1416, 478), (1389, 520), (1379, 509)], [(1407, 476), (1420, 477), (1445, 508), (1437, 520), (1412, 490)]):
    cv2.fillPoly(m, [np.int32(q)], 255)
png('fx-sails-2', sp); jpg('bio-propeller-cliffs', heal(pc, cv2.dilate(m, np.ones((5, 5))), [
    [(866, 382), (872, 360), (893, 330), (930, 318), (960, 318), (972, 345), (982, 372), (974, 386), (998, 520), (850, 520), (878, 384)],
    [(413, 418), (424, 404), (434, 399), (450, 399), (458, 414), (460, 424), (468, 482), (406, 482), (418, 424)],
    [(1380, 481), (1385, 470), (1398, 464), (1408, 470), (1412, 484), (1422, 530), (1375, 530), (1383, 484)]]))

# ---- whirlpools: flatten the ellipse to a circle so it can spin ----
def swirl(im, cx, cy, rx, ry, N=420):
    u, v = np.meshgrid(np.linspace(-1, 1, N, dtype=np.float32), np.linspace(-1, 1, N, dtype=np.float32))
    c = cv2.remap(im, cx + u * rx, cy + v * ry, cv2.INTER_CUBIC); r = np.hypot(u, v)
    return np.dstack([c, (np.clip((1 - r) / .45, 0, 1) ** 1.2 * 255).astype(np.uint8)])

# ---- the look-alike bays: same painting, different time of day, direction and framing ----
wb = rd(SRC + 'bio-whirlpool-bay.jpg')[190:190 + 1069, 330:2230]
wb = cv2.resize(wb, (W, H), interpolation=cv2.INTER_CUBIC)
wb = grade(wb, (1.0, .80, .66), (.98, .84, .72), .95, 1.18)                      # storm light
jpg('bio-whirlpool-bay', wb); png('fx-whirl', swirl(wb, 573, 359, 440, 100))
jpg('bio-tidepools', grade(rd(SRC + 'bio-tidepools.jpg')[:, ::-1], (.86, .86, 1.04), (.82, .93, 1.06), 1.12, 1.04))  # sunrise, mirrored
jpg('bio-bridgewood', grade(rd(SRC + 'bio-bridgewood.jpg')[:, ::-1], (.80, .97, 1.03), (.78, .95, 1.0), 1.1, 1.08))   # golden hour, mirrored
lh = grade(rd(SRC + 'bio-lighthouse-point.jpg'), (.98, .62, .62), (.80, .60, .55), .9, 1.12)                          # dusk
lh = glow(lh, 2300, 470, 420, (.45, .62, 1.0), .55)
jpg('bio-lighthouse-point', glow(lh, 722, 218, 60, (.55, .85, 1.0), .95))

# ---- Shifting Peaks: the floating rocks of Stormspire, up close ----
ms = rd(A + 'map-stormspire.jpg')
sh = cv2.resize(ms[560:1291, 560:1860], (W, H), interpolation=cv2.INTER_LANCZOS4)
sh = cv2.addWeighted(sh, 1.55, cv2.GaussianBlur(sh, (0, 0), 3), -.55, 0)
g = cv2.GaussianBlur(np.random.default_rng(2).normal(0, 9, (H, W)).astype(np.float32), (0, 0), 1.0)
sh = np.clip(sh + g[..., None], 0, 255).astype(np.uint8)
jpg('bio-shifting-peaks', grade(sh, (1.02, .97, .98), (1.0, .96, .98), 1.08, 1.05))

# ---- travel scenes ----
cd = rd(A + 'bio-coral-deep.jpg')[:, ::-1]
jpg('travel-1-arrive', glow(grade(cd, (.80, .88, 1.08), (.92, .96, 1.0), 1.08), 560, 430, 420, (.42, .72, 1.0), .75))
pk = cv2.resize(ms[0:1010, 300:2096], (W, H), interpolation=cv2.INTER_CUBIC)
pk = grade(pk, (.98, .80, .74), (.80, .62, .56), .95, 1.1)
bank = 1130 + 46 * np.sin(xx / 330) + 26 * np.sin(xx / 141 + 1) + .05 * (W - xx)          # a snowbank to stand on
k = np.clip((yy - bank) / 7, 0, 1)[..., None]; d = np.clip((yy - bank) / 260, 0, 1)[..., None]
n = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 60, (H, W)).astype(np.float32), (0, 0), sigmaX=26, sigmaY=5)[..., None] * 1.6
snow = np.array([222, 196, 178]) * (1 - d) + np.array([128, 92, 78]) * d + n
pk = np.clip(pk * (1 - k) + snow * k, 0, 255).astype(np.uint8)
jpg('travel-2-arrive', pk)
mg = rd(A + 'bio-matrix-gate.jpg').copy()
mg = glow(mg, 1200, 620, 230, (.62, .92, 1.0), .8)
mg = paste(mg, rd(A + 'boss-grove-warden-free.png'), 1035, 815, 335, (.92, .92, .84))
mg = paste(mg, rd(A + 'boss-tide-warden-free.png'), 1372, 815, 325, (.95, .92, .84))
jpg('travel-3-leave', mg)
jpg('travel-3-arrive', glow(rd(A + 'intro-3.jpg'), 560, 1050, 330, (.75, .92, 1.0), .35))

# ---- Aurex portrait for the final boss ----
au = rd(A + 'intro-3.jpg'); cx, cy, r = 1040, 640, 190
cr = cv2.resize(au[cy - r:cy + r, cx - r:cx + r], (360, 360), interpolation=cv2.INTER_CUBIC)
a = np.zeros((1440, 1440), np.uint8); cv2.circle(a, (720, 720), 700, 255, -1)
a = cv2.resize(a, (360, 360), interpolation=cv2.INTER_AREA); cv2.circle(cr, (180, 180), 170, (107, 196, 242), 9, cv2.LINE_AA)
png('boss-aurex', np.dstack([cr, a]))
