"""Cuts moving pieces out of three areas: clouds (sky filled in behind them), wave crests and spray, and the Pivot Isles swings.
Input is the finished painting from compose_art.py (or Nano Banana); run after it. Pieces are written as assets/fx-*.webp with positions
printed for js/fx.js. All coordinates are pixels of the 2400x1350 painting."""
import os, sys, cv2, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets') + '/'; F = np.float32
rd = lambda n: cv2.imread(A + n + '.jpg').astype(F); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def jpg(n, im): cv2.imwrite(A + n + '.jpg', im.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
def out(n, col, a): cv2.imwrite(A + n + '.webp', np.dstack([col, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
def feather(h, w, p=.22):   # soft oval-cornered window, so no piece ever shows a cut edge
    y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j].astype(F); r = (np.abs(x) ** 3.2 + np.abs(y) ** 3.2) ** (1 / 3.2); return np.clip((1 - r) / p, 0, 1) ** 1.3
def clouds(name, shapes, prefix):
    """Each shape is a loose outline around one cloud. The sky is filled in from everything around it, then the cloud is what differs."""
    im = rd(name); H = 420; part = im[:H]; hole = np.zeros((H, im.shape[1]), np.uint8)
    for q in shapes: cv2.fillPoly(hole, [np.int32(q)], 255)
    hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))); z = 6; sm = cv2.resize(G(part, 3), None, fx=1 / z, fy=1 / z, interpolation=cv2.INTER_AREA); hs = cv2.resize(hole, (sm.shape[1], sm.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
    fill = cv2.inpaint(sm.clip(0, 255).astype(np.uint8), hs.astype(np.uint8), 3, cv2.INPAINT_NS).astype(F)
    for _ in range(1500): f2 = cv2.blur(cv2.copyMakeBorder(fill, 1, 1, 1, 1, cv2.BORDER_REPLICATE), (3, 3))[1:-1, 1:-1]; fill = np.where(hs[..., None], f2, sm)
    sky = cv2.resize(fill, (im.shape[1], H), interpolation=cv2.INTER_CUBIC); grain = part[:, 1280:1680] - G(part[:, 1280:1680], 3); sky += np.tile(grain, (1, 7, 1))[:, :im.shape[1]]
    edge = G(cv2.erode(hole, np.ones((9, 9), np.uint8)).astype(F) / 255, 9)[..., None]
    for i, q in enumerate(shapes):
        one = np.zeros_like(hole); cv2.fillPoly(one, [np.int32(q)], 255); q = np.array(q); x0, x1, y0, y1 = max(0, q[:, 0].min() - 24), min(im.shape[1], q[:, 0].max() + 24), max(0, q[:, 1].min() - 20), q[:, 1].max() + 20
        d = np.abs(G(part, 1.6) - G(sky, 1.6)).max(axis=2); m = np.clip((d - 4) / 17, 0, 1); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))); m = G(m, 1.3) * G(one.astype(F) / 255, 10)
        foot = np.clip((q[:, 1].max() - np.arange(H)) / 55, 0, 1)[:, None]; m = m * foot; out(f'fx-{prefix}{i + 1}', part[y0:y1, x0:x1], m[y0:y1, x0:x1] * feather(y1 - y0, x1 - x0, .1)); print(prefix, i + 1, (int(x0), int(y0), int(x1 - x0), int(y1 - y0)))
    im[:H] = part * (1 - edge) + sky * edge; jpg(name, im)
def foam(name, boxes, prefix, k=26, wide=22, tint=(250, 236, 226)):
    im = rd(name); v = im.mean(axis=2); d = v - G(v, wide)
    for i, (x0, y0, x1, y1) in enumerate(boxes):
        a = np.clip((d[y0:y1, x0:x1] - 3) / k, 0, 1) * feather(y1 - y0, x1 - x0, .35); col = im[y0:y1, x0:x1] * .45 + np.array(tint, F) * .55; out(f'fx-{prefix}{i + 1}', col, a); print(prefix, i + 1, (x0, y0, x1 - x0, y1 - y0))
def swings(name, items):
    im = rd(name); n = 0; hole = np.zeros(im.shape[:2], np.uint8); parts = []
    for ropes, seat, w in items:
        m = np.zeros(im.shape[:2], np.uint8)
        for r in ropes: cv2.polylines(m, [np.int32(r)], False, 255, w)
        cv2.fillPoly(m, [np.int32(seat)], 255); m = cv2.dilate(m, np.ones((3, 3), np.uint8)); hole |= m; parts.append(m)
    healed = cv2.inpaint(im.astype(np.uint8), cv2.dilate(hole, np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA).astype(F)
    for m, (ropes, seat, w) in zip(parts, items):
        n += 1; ys, xs = np.where(m); x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min(), ys.max() + 5; s = 3
        a = np.clip((np.abs(im - healed).max(axis=2) - 10) / 34, 0, 1) * (m > 0); solid = np.zeros_like(m); cv2.fillPoly(solid, [np.int32(seat)], 255); a = np.maximum(a, solid / 255.0)
        up = lambda z: cv2.resize(z[y0:y1, x0:x1].astype(F), None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); out(f'fx-swing{n}', up(im), up(a).clip(0, 1)); print('swing', n, (int(x0), int(y0), int(x1 - x0), int(y1 - y0)))
    jpg(name, healed)
def cut(name, items, prefix, mode='diff', k=(12, 26), grow=5):
    """Lift whole things (kites, fish, parrots) out of a painting and fill in behind them. Items: (outline, pivot)."""
    im = rd(name); hole = np.zeros(im.shape[:2], np.uint8); al = []
    for q, _ in items:
        m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(q)], 255)
        if mode == 'grab':
            x, y, w, h = cv2.boundingRect(np.int32(q)); X0, Y0, X1, Y1 = max(0, x - 30), max(0, y - 30), x + w + 30, y + h + 30; roi = im[Y0:Y1, X0:X1].astype(np.uint8); g = np.where(m[Y0:Y1, X0:X1] > 0, 3, 0).astype(np.uint8)
            big = cv2.resize(roi, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); g3 = cv2.resize(g, (big.shape[1], big.shape[0]), interpolation=cv2.INTER_NEAREST); cv2.grabCut(big, g3, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
            f = np.isin(g3, (1, 3)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(f); f = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) if n > 1 else f; f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
            m = np.zeros(im.shape[:2], np.uint8); m[Y0:Y1, X0:X1] = cv2.resize(f * 255, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_AREA)
        al.append(m); hole = np.maximum(hole, m)
    fill = cv2.dilate((hole > 20).astype(np.uint8) * 255, np.ones((grow, grow), np.uint8)); healed = cv2.inpaint(im.astype(np.uint8), fill, 5, cv2.INPAINT_TELEA).astype(F)
    if mode == 'grab':   # sweep up crumbs the outline missed, but leave long thin things like kite strings
        z = np.zeros(im.shape[:2], np.uint8); [cv2.fillPoly(z, [np.int32(q)], 255) for q, _ in items]; z = cv2.dilate(z, np.ones((15, 15), np.uint8)); bg = cv2.medianBlur(healed.clip(0, 255).astype(np.uint8), 31).astype(F)
        c = ((np.abs(healed - bg).max(axis=2) > 24) & (z > 0) & (name != 'bio-coral-deep') & (prefix != 'seakite')).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(c, np.ones((3, 3), np.uint8)))
        crumbs = np.isin(lab, [i for i in range(1, n) if st[i, 4] < 420 and max(st[i, 2], st[i, 3]) < 30]); crumbs = cv2.dilate(crumbs.astype(np.uint8) * 255, np.ones((5, 5), np.uint8)); healed = cv2.inpaint(healed.clip(0, 255).astype(np.uint8), crumbs, 4, cv2.INPAINT_TELEA).astype(F); fill = np.maximum(fill, crumbs)
    grain = G(np.random.default_rng(7).normal(0, 1, im.shape[:2]).astype(F), .8)[..., None] * 5.5; soft = G((fill > 0).astype(F), 1.2)[..., None]; healed = im * (1 - soft) + (healed + grain) * soft
    for n, (m, (q, pv)) in enumerate(zip(al, items), 1):
        a = m.astype(F) / 255
        if mode == 'diff': a = np.clip((np.abs(G(im, .5) - G(healed, 1.5)).max(axis=2) - k[0]) / k[1], 0, 1) * G(a, 1.5); a = np.maximum(a, cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) * (a > 0)); body = cv2.morphologyEx((a > .5).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))); a = np.maximum(a, G(cv2.erode(body, np.ones((3, 3), np.uint8)).astype(F), .7) * (m > 0))
        else: a = G(a, .7)
        ys, xs = np.where(a > .05); x0, x1, y0, y1 = xs.min() - 3, xs.max() + 4, ys.min() - 3, ys.max() + 4; x0, y0 = max(0, x0), max(0, y0); up = lambda z: cv2.resize(z[y0:y1, x0:x1], None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC)
        out(f'fx-{prefix}{n}', up(im), up(a).clip(0, 1)); pv = pv or ((x0 + x1) / 2, (y0 + y1) / 2); print(f"['{prefix}{n}', {int(x0)}, {int(y0)}, {int(x1 - x0)}, {int(y1 - y0)}, {round((pv[0] - x0) / (x1 - x0) * 100)}, {round((pv[1] - y0) / (y1 - y0) * 100)}],")
    jpg(name, healed)
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def parrots():
    """The birds sit on a branch, so what's behind them is filled in two parts: pale jungle light above it, wood below."""
    name = 'bio-weavers-jungle'; im = rd(name); H, W = im.shape[:2]
    birds = [([(1367, 160), (1369, 148), (1379, 142), (1395, 142), (1409, 150), (1415, 161), (1429, 170), (1438, 185), (1442, 198), (1430, 204), (1417, 209), (1405, 216), (1399, 220), (1389, 212), (1382, 198), (1380, 180), (1383, 174), (1374, 177)], (1408, 214)),
        ([(1425, 120), (1428, 108), (1439, 103), (1453, 105), (1465, 114), (1471, 127), (1483, 135), (1491, 150), (1497, 168), (1502, 188), (1489, 193), (1474, 192), (1460, 186), (1446, 168), (1439, 150), (1438, 138), (1442, 131), (1433, 135)], (1478, 192))]
    masks = []
    for q, _ in birds: m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(q)], 255); masks.append(m)
    both = masks[0] | masks[1]; wide = cv2.dilate(both, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    top = np.interp(np.arange(W), [1300, 1380, 1397, 1420, 1440, 1458, 1478, 1500, 1530], [262, 232, 221, 207, 198, 190, 181, 166, 140]); yy = np.arange(H)[:, None]; above = yy < top[None] - 1
    unknown = wide.copy(); unknown[(~above) & (yy < 380)] = 255; x0, x1, y0, y1 = 1330, 1540, 70, 260; near = np.zeros((H, W), np.uint8); near[y0 - 12:y1, x0 - 12:x1] = 1; unknown = unknown * near
    light = cv2.inpaint(im.astype(np.uint8), unknown, 4, cv2.INPAINT_TELEA).astype(F); light = np.where((wide > 0)[..., None], G(light, 3), light); wood = cv2.inpaint(im.astype(np.uint8), cv2.dilate(both, np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA).astype(F)
    grain = G(np.random.default_rng(7).normal(0, 1, (H, W)).astype(F), .8)[..., None] * 5; w1 = G(((wide > 0) & above).astype(F), 1.0)[..., None]; w2 = ((both > 0) & ~above).astype(F)[..., None]
    done = im * (1 - w1) + (light + grain) * w1; done = done * (1 - w2) + wood * w2
    for n, (m, (q, pv)) in enumerate(zip(masks, birds), 1):
        a = G(cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(F) / 255, .8); ys, xs = np.where(a > .05); X0, X1, Y0, Y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3; up = lambda z: cv2.resize(z[Y0:Y1, X0:X1], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        out(f'fx-parrot{n}', up(im), up(a).clip(0, 1)); print(f"['parrot{n}', {X0}, {Y0}, {X1 - X0}, {Y1 - Y0}, {round((pv[0] - X0) / (X1 - X0) * 100)}, {round((pv[1] - Y0) / (Y1 - Y0) * 100)}],")
    jpg(name, done)
def fish(): cut('bio-coral-deep', [(box(72, 976, 129, 1014), None), ([(176, 992), (196, 988), (184, 962), (222, 972), (240, 1000), (250, 1012), (236, 1030), (216, 1044), (190, 1026), (174, 1016)], None), (box(456, 1046, 548, 1102), None), (box(586, 1080, 670, 1118), None),
    (box(2003, 924, 2080, 968), None), (box(2068, 976, 2144, 1010), None), (box(2150, 958, 2234, 1004), None), (box(1906, 1020, 1968, 1064), None), (box(1816, 1036, 1872, 1076), None)], 'fish', 'grab', grow=7)
def kites():
    cut('bio-propeller-cliffs', [([(612, 222), (640, 188), (705, 188), (734, 160), (734, 118), (800, 106), (806, 160), (793, 196), (760, 186), (735, 215), (690, 240), (640, 268), (620, 262), (640, 230)], (785, 188)), (box(532, 300, 612, 374), (575, 345)), ([(612, 334), (650, 326), (668, 288), (740, 288), (740, 330), (720, 356), (690, 358), (662, 350), (626, 384), (618, 372)], (700, 340)),
        (box(1196, 92, 1402, 224), (1335, 150)), ([(1360, 262), (1420, 232), (1470, 236), (1500, 215), (1470, 150), (1570, 136), (1650, 150), (1650, 250), (1580, 230), (1540, 250), (1470, 262), (1440, 300), (1370, 316), (1366, 300), (1400, 272)], (1545, 235)), ([(1216, 334), (1286, 334), (1288, 392), (1338, 428), (1340, 466), (1304, 458), (1262, 412), (1216, 388)], (1240, 370)), (box(1618, 276, 1702, 334), None), (box(1614, 366, 1706, 424), (1640, 390)),
        (box(1740, 150, 1852, 236), (1820, 185)), ([(1790, 390), (1796, 312), (1912, 330), (1912, 356), (1868, 380), (1970, 415), (1972, 440), (1944, 466), (1920, 450), (1850, 415), (1840, 390)], (1800, 378)), (box(1998, 370, 2056, 420), (2025, 400))], 'kite', 'grab', grow=9)
    cut('bio-propeller-cliffs', [([(1968, 702), (2050, 704), (2092, 730), (2084, 744), (2060, 740), (2068, 764), (2110, 770), (2140, 758), (2182, 772), (2180, 786), (2140, 786), (2204, 812), (2196, 830), (2160, 828), (2150, 856), (2132, 850), (2110, 806), (2080, 800), (2050, 772), (2010, 766), (2024, 806), (2008, 812), (1990, 780), (1988, 756)], (1985, 770))], 'seakite', 'grab', grow=9)
if __name__ == '__main__':
    foam('bio-tidepools', [(2080, 420, 2390, 520), (1500, 405, 1900, 475), (960, 395, 1290, 465)], 'tw', 20)
    clouds('bio-tidepools', [[(415, 160), (440, 85), (500, 40), (590, 42), (655, 78), (690, 120), (705, 175), (770, 205), (740, 238), (430, 240), (395, 205)], [(780, 195), (815, 148), (870, 128), (915, 145), (940, 195), (1010, 212), (960, 238), (775, 236)],
        [(1775, 255), (1940, 170), (1975, 132), (2065, 132), (2110, 172), (2250, 152), (2399, 138), (2399, 292), (1800, 292)]], 'tc')
    foam('bio-lighthouse-point', [(80, 555, 330, 630), (130, 465, 350, 520), (0, 690, 330, 790), (470, 760, 720, 800), (1160, 395, 1420, 480)], 'lw', tint=(240, 204, 196))
    foam('bio-lighthouse-point', [(370, 540, 470, 660), (470, 655, 600, 770)], 'spray', 22, 30, (242, 208, 200))
    foam('bio-pivot-isles', [(760, 330, 1230, 420), (1850, 250, 2180, 400), (250, 270, 640, 340), (740, 90, 1090, 190)], 'pc', 30, 42, (150, 205, 250))
    swings('bio-pivot-isles', [([[(1045, 562), (1047, 634), (1043, 648)], [(1047, 634), (1051, 646)], [(1078, 561), (1079, 634), (1074, 646)], [(1079, 634), (1083, 646)]], [(1041, 646), (1083, 644), (1086, 653), (1044, 658)], 3),
        ([[(1910, 628), (1911, 706), (1904, 727)], [(1911, 706), (1918, 733)], [(1947, 625), (1948, 705), (1940, 721)], [(1948, 705), (1957, 722)]], [(1899, 726), (1954, 718), (1961, 729), (1918, 742), (1901, 734)], 3),
        ([[(472, 562), (472, 607)], [(487, 562), (488, 606)]], [(468, 606), (491, 604), (493, 610), (471, 614)], 2), ([[(1503, 570), (1504, 621)], [(1522, 571), (1522, 620)]], [(1499, 619), (1523, 618), (1525, 625), (1501, 627)], 2)])
    parrots(); fish(); kites()
