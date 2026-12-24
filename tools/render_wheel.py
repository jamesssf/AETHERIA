"""Mirror Lake's waterwheel as a real solid: front and back rims, spokes, sole boards, paddles and falling water, all turning
together. Renders one eighth of a turn (the wheel then looks the same again) as a sheet of frames: assets/fx-wheel.webp"""
import os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); src = cv2.imread(R + '/art-src/bio-mirror-lake.jpg'); crop = src[840:1080, 1840:2110]
Z = 1.6; W, H = int(810 * Z), int(720 * Z); big = cv2.resize(crop, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)   # drawing space: the crop enlarged 3x, times Z
F = np.float32; C = np.array([340., 388.], F); RX, RY = 250., 291.; D = np.array([105., -23.], F); INK = (24, 33, 46)
P = lambda th, r, z=0: C + D * z + np.array([np.cos(th) * RX * r, np.sin(th) * RY * r])
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = xx / Z, yy / Z
def disc(r, z): c = C + D * z; return np.hypot((X - c[0]) / RX, (Y - c[1]) / RY) < r
def fill(im, pts, col): cv2.fillPoly(im, [np.int32(np.array(pts) * Z * 16)], col, cv2.LINE_AA, 4)
def line(im, pts, w, col=INK, closed=False): cv2.polylines(im, [np.int32(np.array(pts) * Z * 16)], closed, col, max(1, int(round(w * Z))), cv2.LINE_AA, 4)
circ = lambda r, z, a=0, b=2 * np.pi: [P(t, r, z) for t in np.linspace(a, b, 90)]
# one painted face (rim and eight spokes), rebuilt flat from the cleanest spoke in the painting
N = 700; v, u = np.mgrid[-1:1:N * 1j, -1:1:N * 1j].astype(np.float32); r = np.hypot(u, v); th = np.degrees(np.arctan2(v, u)) + 45
k = np.floor((th + 22.5) / 45); a = th - k * 45; a = np.where(k % 2 == 0, a, -a); t = np.radians(a - 45)
face = cv2.remap(cv2.GaussianBlur(crop, (0, 0), .4), ((C[0] + r * np.cos(t) * RX) / 3).astype(F), ((C[1] + r * np.sin(t) * RY) / 3).astype(F), cv2.INTER_CUBIC).astype(np.float32)
side = np.abs(r * np.sin(np.radians(a))); fa = np.maximum((r > .775) & (r < .99), (side < .066) & (r < .85)).astype(np.float32); fa = cv2.GaussianBlur(fa, (0, 0), 1.1)
def put_face(im, ang, z, shade):
    c = C + D * z; U, V = (X - c[0]) / RX, (Y - c[1]) / RY; ca, sa = np.cos(ang), np.sin(ang); u, v = U * ca + V * sa, -U * sa + V * ca
    mx, my = ((u + 1) / 2 * (N - 1)).astype(F), ((v + 1) / 2 * (N - 1)).astype(F); col = cv2.remap(face, mx, my, cv2.INTER_LINEAR); al = cv2.remap(fa, mx, my, cv2.INTER_LINEAR, borderValue=0)[..., None]
    return (im * (1 - al) + col * shade * al).astype(F)
# the wall behind: real stones from beside the mill, in shadow
wall = cv2.resize(crop[55:135, 215:270], None, fx=3 * Z, fy=3 * Z, interpolation=cv2.INTER_CUBIC); wall = np.hstack([wall, wall[:, ::-1]] * 3); wall = np.vstack([wall, wall[::-1]] * 2)[:H, :W].astype(np.float32) * np.array([.42, .40, .40], np.float32)
def wood(base, lit, seed): b = np.array(base) * lit; return tuple(float(q) for q in b * (1 + .05 * np.sin(seed * 7.3)))
rng = np.random.default_rng(3); DROPS = [(rng.uniform(0, 1), rng.uniform(-1, 1), rng.uniform(.6, 1.3), int(rng.integers(1, 3))) for _ in range(34)]; SPL = [(rng.uniform(0, 1), rng.uniform(-1, 1), rng.uniform(.5, 1.2)) for _ in range(40)]
front = np.zeros((H, W), np.uint8)   # hub, stones and grass that stand in front of the wheel, taken straight from the painting
cv2.fillPoly(front, [np.int32(np.array([(165, 458), (226, 432), (226, 385), (245, 366), (290, 360), (315, 355), (350, 358), (366, 385), (366, 430), (345, 452), (386, 466), (398, 585), (440, 640), (432, 720), (0, 720), (0, 610), (108, 600), (145, 525)]) * Z)], 255, cv2.LINE_AA)
front = cv2.GaussianBlur(front, (0, 0), 1.2)[..., None] / 255.0
hull = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(hull, cv2.convexHull(np.int32(np.array(circ(1.005, 0) + circ(1.005, 1)) * Z)), 255); hullm = hull > 0
def frame(q, n):
    ang = q / n * np.pi / 4; im = big.copy(); im[hullm] = np.array([22, 28, 38])
    inside = disc(.79, 1); im[inside] = wall[inside]
    im = put_face(im, ang, 1, .55); line(im, circ(1, 1), 5); line(im, circ(.78, 1), 3)
    near = disc(.79, 0)   # inner side of the sole boards, seen through the front spokes on the left
    m = near & ~disc(.79, 1); im[m] = np.array([26, 38, 54])
    lay = im.copy()
    for i in range(32):
        a = ang + i * np.pi / 16; p0, p1 = P(a, .79, 0), P(a, .79, 1); line(lay, [p0, p1], 2.2, (16, 24, 34))
    im[m] = lay[m]
    axle = [P(0, 0, 0) + [0, -26], P(0, 0, 1) + [0, -22], P(0, 0, 1) + [0, 22], P(0, 0, 0) + [0, 26]]; fill(im, axle, (38, 58, 84)); line(im, axle, 3, closed=True)
    outer = im.copy(); sole = hullm & ~near & ~(disc(.785, 1)); band = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(band, cv2.convexHull(np.int32(np.array(circ(.79, 0) + circ(.79, 1)) * Z)), 255)
    drum = (band > 0) & ~near; outer[drum] = np.array([30, 44, 62])
    for i in range(32): a = ang + i * np.pi / 16; line(outer, [P(a, .79, 0), P(a, .79, 1)], 2, (17, 26, 36))
    order = sorted(range(16), key=lambda i: np.cos(ang + i * np.pi / 8))   # paddles: far side first
    for i in order:
        a = ang + i * np.pi / 8; q4 = [P(a, .77, .03), P(a, 1.0, .03), P(a, 1.0, .97), P(a, .77, .97)]; lit = .62 + .42 * max(0, -np.sin(a - .35))
        th2 = a + .055; edge = [P(a, 1.0, .03), P(th2, 1.0, .03), P(th2, 1.0, .97), P(a, 1.0, .97)]
        fill(outer, edge, wood((52, 76, 104), lit * .7, i)); line(outer, edge, 2.4, closed=True)
        fill(outer, q4, wood((78, 110, 146), lit, i))
        for f in (.3, .62): line(outer, [P(a, .77 + .23 * f, .05), P(a, .77 + .23 * f, .95)], 1, wood((54, 78, 106), lit, i))
        line(outer, q4, 3, closed=True)
    vis = hullm & ~disc(.785, 0) ; keep = disc(.99, 1) & ~disc(.78, 1)   # the back rim's inner face peeks out past the paddles
    im[vis] = outer[vis]
    rim = np.zeros((H, W), np.uint8); cv2.polylines(rim, [np.int32(np.array(circ(.975, 1)) * Z)], True, 255, int(13 * Z), cv2.LINE_AA); rm = (rim[..., None] / 255.0) * ((~disc(.985, 0))[..., None]); im = im * (1 - rm) + np.array([56, 82, 114.]) * rm; im = im.astype(F)
    lay = im.copy(); line(lay, circ(1.0, 1), 4.5); line(lay, circ(.95, 1), 2.4); o = ~disc(.985, 0); im[o] = lay[o]
    im = put_face(im, ang, 0, 1.0); line(im, circ(1.0, 0), 4.5); line(im, circ(.775, 0), 2.6)
    w = np.zeros((H, W), np.float32); f = q / n   # water: poured over the paddles on the falling side, splashing at the foot
    for o in range(7):   # a soft sheet of falling water under the bright streaks
        pts = np.int32([[(612 + o * 6 + 5 * np.sin(j * .55 + o * 1.7 - 2 * np.pi * f)) * Z, (360 + j * 11) * Z] for j in range(30)]); cv2.polylines(w, [pts], False, .26 + .1 * np.sin(o * 2 + 2 * np.pi * f), int(7 * Z), cv2.LINE_AA)
    w = cv2.GaussianBlur(w, (0, 0), 4)
    for p, o, s, c in DROPS:
        y = (p + f * c) % 1; x0 = 628 + o * 30 + 14 * np.sin(p * 9); y0 = 330 + y * 350; L = 62 * s * (.5 + y); cv2.line(w, (int(x0 * Z), int(y0 * Z)), (int((x0 + 2) * Z), int((y0 + L) * Z)), float(.62 * np.sin(np.pi * min(1, y * .92 + .08)) ** .6), int(3.2 * s * Z), cv2.LINE_AA)
    for p, o, s in SPL:
        y = (p + f) % 1; x = 640 + o * (30 + 55 * y); h = 690 - np.sin(np.pi * y) * 58 * s; cv2.circle(w, (int(x * Z), int(h * Z)), int((1 + 3.4 * s * (1 - y * .5)) * Z), float(.85 * (1 - y)), -1, cv2.LINE_AA)
    w = cv2.GaussianBlur(w, (0, 0), 1.9)[..., None]; im = im * (1 - w) + np.array([250, 246, 236]) * w
    im = im * (1 - front) + big * front
    m = np.maximum(cv2.GaussianBlur(cv2.dilate(hull, np.ones((9, 9), np.uint8)), (0, 0), 2)[..., None] / 255.0, np.clip(w * 1.3, 0, 1))
    return im.clip(0, 255), m[..., 0] * 255
FW, FH, COLS, ROWS = 324, 288, 6, 4; sheet = np.zeros((FH * ROWS, FW * COLS, 4), np.uint8)
for q in range(COLS * ROWS):
    im, m = frame(q, COLS * ROWS); g = np.dstack([cv2.resize(im, (FW, FH), interpolation=cv2.INTER_AREA), cv2.resize(m, (FW, FH), interpolation=cv2.INTER_AREA)]).round().clip(0, 255).astype(np.uint8)
    sheet[(q // COLS) * FH:(q // COLS + 1) * FH, (q % COLS) * FW:(q % COLS + 1) * FW] = g
cv2.imwrite(R + '/assets/fx-wheel.webp', sheet, [cv2.IMWRITE_WEBP_QUALITY, 88])
