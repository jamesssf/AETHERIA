"""Motion maps: for each painting, a small picture that tells js/living.js what moves and how.
Top half: R,G = flow direction (128 = still), B = timing offset. Bottom half: R,G = sway amount, B = ripple amount.
All shapes are in the 1600x900 map space. Run after changing a painting: python3 tools/motion_maps.py [name ...] && python3 tools/build_assets.py"""
import os, sys, cv2, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets') + '/'
W, H = 800, 450
Y, X = np.mgrid[0:H, 0:W].astype(np.float32) * 2          # 1600x900 coordinates
def noise(seed, s): n = cv2.GaussianBlur(np.random.default_rng(seed).normal(0, 1, (H, W)).astype(np.float32), (0, 0), s); return (n - n.min()) / np.ptp(n)
NOISE = noise(4, 26)

class Map:
    def __init__(s, name):
        s.name = name; im = cv2.resize(cv2.imread(A + name + '.jpg'), (W, H), interpolation=cv2.INTER_AREA)
        s.h, s.s, s.v = [c.astype(np.int32) for c in cv2.split(cv2.cvtColor(im, cv2.COLOR_BGR2HSV))]
        s.flow = np.zeros((H, W, 2), np.float32); s.sway = np.zeros((H, W, 2), np.float32); s.rip = np.zeros((H, W), np.float32); s.ph = NOISE.copy()
    def poly(s, pts):
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32([(x / 2, y / 2) for x, y in pts])], 255); return m > 0
    def soft(s, m, f=5, inset=3):
        m = m.astype(np.uint8) * 255
        if inset: m = cv2.erode(m, np.ones((inset, inset), np.uint8))
        return cv2.GaussianBlur(m, (0, 0), f).astype(np.float32) / 255 * (m > 0 if inset else 1)
    def hue(s, lo, hi, smin=0, vmin=0, smax=255, vmax=255, close=5):
        m = ((s.h >= lo) & (s.h <= hi) & (s.s >= smin) & (s.s <= smax) & (s.v >= vmin) & (s.v <= vmax)).astype(np.uint8)
        return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((close, close), np.uint8)) > 0
    # --- kinds of motion ---
    def fall(s, pts, d=(0, 1), mag=1.0):
        m = s.soft(s.poly(pts), 4, 0); L = np.hypot(*d)
        for i in (0, 1): s.flow[..., i] = s.flow[..., i] * (1 - m) + m * mag * d[i] / L
    def clouds(s, pts, mag=.2, d=(1, 0), pred=None):
        mag *= 1.7
        m = s.poly(pts) & ~s.hue(28, 88, 70)
        if pred is not None: m &= pred
        s.fall_mask(s.soft(m, 9, 13), d, mag)
    def fall_mask(s, m, d, mag):
        for i in (0, 1): s.flow[..., i] += m * mag * d[i]
    def water(s, pts=None, pred=None, amp=.7, d=(0, 0)):
        m = s.poly(pts) if pts else np.ones((H, W), bool)
        if pred is not None: m = m & pred
        k = s.soft(m, 4, 3); s.rip = np.maximum(s.rip, k * amp); s.fall_mask(k, d, 1)
    def leaves(s, amp=.3, pts=None, pred=None):
        m = s.hue(26, 88, 60) if pred is None else pred
        if pts: m = m & s.poly(pts)
        k = s.soft(m, 4, 0); s.sway[..., 0] = np.maximum(s.sway[..., 0], k * amp); s.sway[..., 1] = np.maximum(s.sway[..., 1], k * amp * .25)
    def tree(s, pts, amp=.7):                              # rooted at the bottom, moves most at the top
        ys = [p[1] for p in pts]; k = s.soft(s.poly(pts), 7, 0) * np.clip((max(ys) - Y) / (max(ys) - min(ys)), 0, 1)
        s.sway[..., 0] = np.maximum(s.sway[..., 0], k * amp); m = s.poly(pts); s.ph = np.where(k > .05, np.float32(NOISE[m].mean()) + (X - X[m].mean()) / 2500, s.ph)
    def piece(s, pts, ax=0, ay=.6, phase=0, f=5):          # a solid piece that floats as one
        k = s.soft(s.poly(pts), f, 0); s.sway[..., 0] = s.sway[..., 0] * (1 - k) + k * ax; s.sway[..., 1] = s.sway[..., 1] * (1 - k) + k * ay
        s.ph = np.where(k > .02, phase, s.ph)
    def vortex(s, cx, cy, rx, ry, mag=.6):
        u, v = (X - cx) / rx, (Y - cy) / ry; r = np.hypot(u, v) + 1e-4; k = np.clip((1 - r) / .3, 0, 1) * np.clip(r / .15, 0, 1)
        s.flow[..., 0] = s.flow[..., 0] * (1 - k) + k * mag * (-v / r); s.flow[..., 1] = s.flow[..., 1] * (1 - k) + k * mag * (u / r) * ry / rx
    def save(s):
        e = lambda a: np.clip(np.round(a * 127 + 128), 1, 255)
        top = np.dstack([s.ph.clip(0, 1) * 255, e(s.flow[..., 1]), e(s.flow[..., 0])]); bot = np.dstack([s.rip.clip(0, 1) * 255, e(s.sway[..., 1]), e(s.sway[..., 0])])
        sm = lambda a: cv2.resize(a.astype(np.float32), (400, 225), interpolation=cv2.INTER_AREA)
        cv2.imwrite(A + 'mo-' + s.name + '.png', np.vstack([sm(top), sm(bot)]).round().astype(np.uint8))
    def kite(s, x, y, r, phase): s.piece([(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)], .55, .5, phase, 7)

SEA = lambda m, smin=45: m.hue(82, 118, smin)
def windmill_meadows(m): m.clouds([(0, 0), (1600, 0), (1600, 150), (0, 170)]); m.leaves(.32); m.tree([(0, 380), (0, 120), (110, 110), (220, 180), (210, 400)], .6); m.tree([(1430, 180), (1600, 160), (1600, 260), (1440, 270)], .5)
def twin_falls(m):
    m.leaves(.32); m.water([(220, 480), (640, 415), (1040, 465), (1050, 500), (830, 515), (700, 595), (240, 600)], m.hue(50, 110, 45), .8)
    m.fall([(268, 112), (388, 112), (400, 260), (440, 490), (285, 490)], (.16, 1), .95); m.fall([(500, 112), (600, 112), (640, 410), (520, 415)], (.1, 1), .9); m.clouds([(1000, 0), (1600, 0), (1600, 60), (1250, 90), (1000, 40)])
def mirror_lake(m):
    m.clouds([(0, 0), (1600, 0), (1600, 130), (1000, 190), (0, 160)]); m.leaves(.3); m.water([(590, 520), (800, 430), (1400, 420), (1260, 560), (1240, 690), (820, 670), (740, 580)], None, .75)
    m.tree([(1180, 420), (1180, 270), (1330, 270), (1330, 420)], .8); m.tree([(600, 690), (590, 550), (810, 550), (800, 690)], .5); m.tree([(40, 300), (40, 150), (200, 150), (200, 300)], .5)
def bridgewood(m): m.leaves(.42); m.piece([(925, 215), (1230, 215), (1230, 300), (1080, 300), (930, 262)], .05, .4, .3, 9); m.piece([(925, 325), (1160, 325), (1160, 360), (930, 365)], 0, .25, .6, 6); m.clouds([(0, 0), (380, 0), (340, 140), (0, 120)])
def lighthouse_point(m):
    m.clouds([(0, 0), (1600, 0), (1600, 170), (560, 200), (560, 60), (400, 60), (400, 210), (0, 210)]); m.water([(0, 228), (400, 228), (400, 330), (320, 380), (300, 460), (460, 520), (520, 580), (520, 650), (0, 640)], m.hue(100, 135, 70), .9, (.10, 0))
    m.water([(560, 225), (900, 225), (1060, 290), (640, 300)], m.hue(100, 140, 50), .6); m.tree([(0, 800), (0, 600), (220, 600), (260, 800)], .5); m.tree([(1330, 720), (1400, 580), (1600, 560), (1600, 720)], .5); m.tree([(350, 760), (400, 640), (760, 640), (760, 760)], .25)
def tidepools(m):
    m.clouds([(0, 0), (1600, 0), (1600, 215), (700, 205), (400, 170), (0, 160)]); m.water([(560, 235), (1600, 235), (1600, 425), (1240, 420), (1150, 340), (900, 320), (560, 290)], None, .8, (.10, 0))
    m.water([(940, 640), (1180, 560), (1260, 680), (1200, 800), (980, 780)], None, .6); m.leaves(.18, pred=m.hue(10, 60, 110, 60)); m.tree([(0, 830), (0, 640), (190, 660), (200, 830)], .5); m.water([(820, 435), (990, 440), (980, 480), (840, 480)], None, .5)
def whirlpool_bay(m):
    m.clouds([(0, 0), (1600, 0), (1600, 40), (1100, 70), (700, 115), (0, 115)]); m.water([(0, 130), (660, 130), (900, 190), (700, 330), (840, 470), (560, 590), (120, 590), (60, 520), (0, 460)], m.hue(80, 118, 60), .85); m.leaves(.32)
def backwater_mangroves(m):
    m.clouds([(300, 0), (1600, 0), (1600, 200), (1100, 210), (500, 150)]); m.leaves(.36); m.water([(0, 400), (400, 410), (640, 560), (960, 610), (700, 720), (500, 900), (0, 900)], m.hue(35, 118, 15, 90), .75)
    m.tree([(1420, 290), (1380, 100), (1600, 90), (1600, 290)], .9); m.tree([(1190, 230), (1190, 160), (1250, 160), (1250, 230)], .6)
def weavers_jungle(m): m.leaves(.5); m.piece([(905, 60), (1000, 60), (1010, 210), (960, 215), (905, 160)], .25, .3, .2); m.tree([(0, 900), (0, 640), (260, 640), (260, 900)], .6); m.tree([(1240, 640), (1200, 450), (1330, 450), (1360, 640)], .5)
def coral_deep(m):
    m.clouds([(0, 0), (1600, 0), (1600, 190), (1200, 220), (0, 230)], .22); m.water([(0, 290), (1600, 290), (1600, 580), (0, 580)], m.hue(75, 112, 40), .7); m.water([(0, 600), (1600, 600), (1600, 900), (0, 900)], None, .8)
    for i, (x0, x1, y) in enumerate([(0, 130, 690), (110, 300, 660), (290, 400, 750), (390, 560, 770), (930, 1200, 690), (1220, 1340, 730), (1310, 1440, 680), (1400, 1600, 730)]): m.tree([(x0, 900), (x0, y), (x1, y), (x1, 900)], .75)
def corkscrew_caves(m): m.water(None, m.hue(82, 112, 85, 45) & (Y > 440), .95); m.water([(880, 330), (1180, 330), (1180, 600), (1000, 600), (1000, 440)], m.hue(75, 112, 40), .9, (0, .08)); m.clouds([(890, 210), (980, 180), (1100, 220), (1110, 300), (900, 300)])
def pivot_isles(m):
    m.clouds([(0, 0), (1600, 0), (1600, 230), (900, 300), (500, 300), (0, 300)], .24); m.water([(0, 430), (1600, 430), (1600, 900), (0, 900)], m.hue(0, 179, 95, 150, close=3), .95)
    dock = m.soft(m.poly([(330, 615), (560, 555), (850, 475), (870, 500), (700, 565), (420, 655)]) | m.poly([(1040, 670), (1080, 610), (1460, 525), (1475, 555), (1190, 640), (1180, 670), (1600, 730), (1600, 840), (1300, 790), (1090, 740)]) | m.poly([(780, 455), (1110, 430), (1110, 470), (800, 490)]), 3, 0); m.rip *= 1 - dock
    for p in ([(420, 440), (420, 300), (530, 300), (520, 440)], [(1490, 440), (1490, 290), (1600, 290), (1600, 440)], [(1115, 440), (1115, 325), (1185, 325), (1185, 440)], [(140, 390), (140, 325), (200, 325), (200, 390)], [(170, 820), (180, 660), (280, 660), (290, 820)], [(0, 600), (0, 500), (110, 500), (100, 600)]): m.tree(p, .85)
def propeller_cliffs(m):
    m.clouds([(0, 0), (1600, 0), (1600, 330), (0, 230)], .2); m.leaves(.34); m.water([(1040, 410), (1600, 410), (1600, 800), (1300, 700), (900, 610), (860, 530)], m.hue(75, 118, 28), .85, (-.06, .02))
    for i, k in enumerate([(500, 110, 90), (890, 105, 70), (1030, 130, 105), (440, 220, 70), (840, 245, 50), (1240, 245, 75), (1370, 510, 90), (330, 185, 26), (195, 210, 26), (1215, 125, 32), (1100, 265, 28), (1430, 320, 34), (770, 240, 28)]): m.kite(*k, (i * .37) % 1)
def glacier_looms(m): m.clouds([(0, 0), (1600, 0), (1600, 60), (1200, 90), (500, 120), (0, 170)], .2, pred=m.hue(0, 179, 0, 150)); m.water([(0, 200), (1600, 200), (1600, 520), (0, 520)], m.hue(88, 112, 75), .3)
def fountain_gorge(m):
    for p, d, k in [([(100, 420), (190, 410), (330, 610), (400, 900), (235, 900), (190, 620)], (.4, 1), 1), ([(515, 0), (590, 0), (625, 350), (540, 320)], (.1, 1), .9), ([(1090, 230), (1180, 190), (1130, 420), (1120, 570), (1000, 590), (1020, 470)], (-.15, 1), .95),
                    ([(540, 710), (750, 745), (760, 900), (540, 900)], (0, 1), .8), ([(700, 500), (960, 480), (960, 590), (730, 560)], (0, 1), .4)]: m.fall(p, d, k)
def shifting_peaks(m):
    m.water([(560, 480), (1000, 500), (1100, 600), (820, 760), (600, 900), (0, 900), (0, 830), (500, 830), (760, 690)], m.hue(88, 112, 55), .8, (-.05, .05)); m.vortex(1080, 55, 330, 62, .5)
    for p, k in [([(455, 415), (570, 420), (590, 615), (465, 600)], .9), ([(1000, 335), (1062, 335), (1062, 525), (1005, 520)], .9), ([(825, 390), (870, 380), (865, 480), (825, 470)], .7), ([(550, 110), (680, 130), (680, 215), (560, 215)], .4)]: m.fall(p, (0, 1), k)
    for i, p in enumerate([[(690, 215), (775, 158), (900, 155), (897, 220), (812, 335), (690, 290)], [(610, 195), (692, 190), (690, 245), (615, 250)], [(900, 212), (1015, 235), (1005, 295), (905, 290)], [(925, 168), (985, 165), (980, 208), (928, 210)], [(1035, 262), (1095, 262), (1095, 292), (1035, 292)]]): m.piece(p, .12, [.85, .7, .6, .8, .6][i], [.0, .45, .7, .25, .55][i], 4)
    for p in ([(120, 720), (120, 580), (380, 580), (380, 720)], [(1150, 720), (1150, 550), (1390, 550), (1390, 720)], [(0, 420), (0, 320), (260, 320), (260, 420)], [(1310, 340), (1310, 240), (1590, 240), (1590, 340)]): m.tree(p, .3)
def cyclone_plateau(m):
    m.clouds([(0, 0), (1600, 0), (1600, 280), (1350, 300), (1280, 260), (0, 270)], .3, pred=m.hue(0, 179, 0, 60)); m.fall([(860, 230), (1080, 200), (1050, 440), (870, 440)], (1, .12), .55); m.vortex(985, 105, 430, 125, .8)
    k = m.soft(m.hue(0, 179, 70, 60, close=3) & m.poly([(0, 495), (200, 520), (480, 580), (720, 645), (960, 640), (1180, 590), (1500, 520), (1600, 520), (1600, 570), (1200, 660), (960, 700), (700, 700), (460, 640), (0, 540)]), 2, 0); m.sway[..., 1] = k * .5; m.sway[..., 0] = k * .3; m.ph = np.where(k > .02, (X / 260) % 1 * .5, m.ph)
def stairs_of_the_sky(m):
    m.clouds([(420, 0), (1600, 0), (1600, 330), (1050, 230), (800, 280), (640, 190)], .22, pred=m.hue(0, 179, 0, 170)); pale = m.hue(0, 179, 0, 165, 95)
    m.clouds([(0, 380), (230, 360), (200, 520), (260, 900), (0, 900)], .32, pred=pale); m.clouds([(1000, 400), (1600, 440), (1600, 900), (1400, 760), (1180, 580)], .32, (-1, 0), pale); m.leaves(.28)
def matrix_gate(m):
    k = m.soft(m.poly([(0, 0), (1600, 0), (1600, 390), (1080, 440), (970, 440), (970, 150), (880, 110), (720, 110), (630, 160), (630, 440), (520, 440), (0, 400)]) & m.hue(40, 160, 45, 60, close=9), 9, 5)
    k = np.maximum(k, m.soft(m.poly([(725, 470), (725, 260), (800, 200), (875, 260), (875, 470)]), 6, 3)); m.sway[..., 0] = k * .95; m.sway[..., 1] = k * .25; m.fall_mask(k, (.12, 0), 1); m.leaves(.25, [(0, 560), (1600, 560), (1600, 900), (0, 900)], m.hue(10, 40, 50))
def _breath(m, pts, y0, y1, amp, ax=0):
    k = m.soft(m.poly(pts), 9, 0) * np.clip((y1 - Y) / (y1 - y0), 0, 1); m.sway[..., 1] = np.maximum(m.sway[..., 1], k * amp); m.sway[..., 0] = np.maximum(m.sway[..., 0], k * ax); m.ph = np.where(k > .01, .5, m.ph)
def aurex_summit(m):
    m.clouds([(0, 0), (1600, 0), (1600, 380), (1450, 300), (1300, 90), (980, 60), (800, 130), (560, 300), (0, 440)], .28); m.clouds([(0, 420), (180, 420), (80, 560), (200, 900), (0, 900)], .32); m.clouds([(1540, 380), (1600, 380), (1600, 900), (1260, 860), (1480, 600)], .32)
    _breath(m, [(810, 390), (830, 110), (980, 60), (1430, 230), (1420, 330), (1220, 330), (1180, 400)], 90, 400, .75); m.piece([(985, 480), (1100, 500), (1110, 560), (1000, 520)], .3, .15, .3, 8); m.leaves(.3, [(0, 480), (1500, 480), (1500, 900), (0, 900)], m.hue(130, 179, 40, 60))
def aurex_summit_awake(m):
    m.clouds([(0, 0), (1600, 0), (1600, 300), (1480, 240), (1400, 40), (0, 420)], .28); m.clouds([(0, 420), (120, 420), (70, 560), (200, 900), (0, 900)], .32); _breath(m, [(620, 420), (600, 60), (1500, 40), (1480, 360), (1260, 420)], 40, 420, .9, .2)
def world(m): m.water(None, SEA(m, 70) & (Y > 190), .6); m.clouds([(0, 0), (1000, 0), (820, 150), (470, 100), (0, 130)], .22); m.clouds([(700, 0), (1600, 0), (1600, 80), (1260, 40), (900, 100)], .25); m.fall([(535, 270), (572, 270), (572, 410), (535, 410)], (0, 1), .7); m.fall([(645, 230), (675, 230), (675, 380), (645, 380)], (0, 1), .7); m.leaves(.14)
def greenreach(m): m.clouds([(0, 0), (1600, 0), (1600, 40), (500, 70), (0, 90)], .22); m.leaves(.2); m.water(None, SEA(m, 40) & (Y > 180), .6); m.fall([(348, 175), (425, 175), (440, 345), (365, 345)], (.08, 1), .9); m.fall([(515, 165), (562, 165), (555, 320), (518, 320)], (0, 1), .9)
def tidewild(m): m.water(None, m.hue(78, 115, 70), .7); m.leaves(.2); m.vortex(690, 205, 130, 62, .7)
def stormspire(m): m.clouds([(0, 0), (1600, 0), (1600, 230), (1000, 190), (930, 40), (780, 30), (560, 200), (0, 260)], .32); m.vortex(965, 335, 170, 58, .7); m.fall([(625, 600), (720, 600), (720, 700), (625, 700)], (0, 1), .8); m.fall([(910, 580), (955, 580), (955, 670), (910, 670)], (0, 1), .8); m.water(None, m.hue(90, 112, 90) & (Y > 640), .4)

G = globals(); BIO = ['windmill-meadows', 'twin-falls', 'mirror-lake', 'bridgewood', 'lighthouse-point', 'tidepools', 'whirlpool-bay', 'backwater-mangroves', 'weavers-jungle', 'coral-deep', 'corkscrew-caves', 'pivot-isles', 'propeller-cliffs', 'glacier-looms', 'fountain-gorge', 'shifting-peaks', 'cyclone-plateau', 'stairs-of-the-sky', 'matrix-gate', 'aurex-summit', 'aurex-summit-awake']
for n in ['bio-' + b for b in BIO] + ['map-' + c for c in ('world', 'greenreach', 'tidewild', 'stormspire')]:
    if len(sys.argv) > 1 and not any(a in n for a in sys.argv[1:]): continue
    m = Map(n); G[n[4:].replace('-', '_')](m); m.save()

# Mirror Lake's waterwheel: rebuild one clean spoke and rim section into a whole wheel, take the painted
# spokes out from behind it, and keep the hub and stones as a piece in front.
if len(sys.argv) < 2 or 'mirror' in sys.argv[1]:
    src = cv2.imread(os.path.join(A, '..', 'art-src', 'bio-mirror-lake.jpg')); cx, cy, rx, ry = 1840 + 340 / 3, 840 + 388 / 3, 250 / 3, 291 / 3; N = 300
    v, u = np.mgrid[-1:1:N * 1j, -1:1:N * 1j].astype(np.float32); r = np.hypot(u, v); th = np.degrees(np.arctan2(v, u)) + 45
    k = np.floor((th + 22.5) / 45); a = th - k * 45; a = np.where(k % 2 == 0, a, -a); t = np.radians(a - 45)
    c = cv2.remap(src, cx + r * np.cos(t) * rx, cy + r * np.sin(t) * ry, cv2.INTER_CUBIC)
    side = np.abs(r * np.sin(np.radians(a))); al = np.maximum(((r > .77) & (r < .985)), (side < .068) & (r < .9)).astype(np.float32)
    cv2.imwrite(A + 'fx-wheel.png', np.dstack([c, cv2.GaussianBlur(al, (0, 0), .9) * 255]).astype(np.uint8))
    yy, xx = np.mgrid[0:src.shape[0], 0:src.shape[1]]; U, V = (xx - cx) / rx, (yy - cy) / ry; RR = np.hypot(U, V); hole = np.zeros(src.shape[:2], np.uint8)
    for x, y in [(317, 112), (485, 212), (552, 428), (490, 612), (148, 195), (98, 392)]: cv2.line(hole, (int(1840 + 340 / 3), int(840 + 388 / 3)), (int(1840 + x / 3), int(840 + y / 3)), 255, 14)
    hole[RR > .78] = 0
    out = cv2.inpaint(src, hole, 4, cv2.INPAINT_TELEA); cv2.imwrite(A + 'bio-mirror-lake.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
    q = np.zeros((240 * 4, 270 * 4), np.uint8)
    cv2.fillPoly(q, [np.int32([(x * 4 / 3, y * 4 / 3) for x, y in [(165, 458), (226, 432), (226, 385), (245, 366), (290, 360), (315, 355), (350, 358), (366, 385), (366, 430), (345, 452), (386, 466), (398, 585), (440, 640), (432, 720), (60, 720), (108, 600), (145, 525)]])], 255)
    cv2.imwrite(A + 'fx-wheel-front.png', np.dstack([src[840:1080, 1840:2110], cv2.resize(q, (270, 240), interpolation=cv2.INTER_AREA)]))
