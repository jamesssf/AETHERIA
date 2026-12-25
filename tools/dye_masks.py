"""Marks which pixels of each character's outfit can be dyed (white = cloth). Writes assets/dye-<character>.png."""
import os, cv2, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets') + '/'
def go(n, lo, hi, smin, vmin, keep=None, cut=()):
    im = cv2.imread(A + f'char-{n}.png', cv2.IMREAD_UNCHANGED); h, s, v = [c.astype(int) for c in cv2.split(cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV))]
    m = ((h >= lo) & (h <= hi) & (s >= smin) & (v >= vmin) & (im[..., 3] > 60)).astype(np.uint8) * 255
    R = np.zeros_like(m); cv2.fillPoly(R, [np.int32(keep or [(0, 0), (900, 0), (900, 900), (0, 900)])], 255)
    for c in cut: cv2.fillPoly(R, [np.int32(c)], 0)
    m &= R; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) & R
    cnt, lab, st, _ = cv2.connectedComponentsWithStats(m); m[np.isin(lab, [i for i in range(1, cnt) if st[i, 4] < 60])] = 0
    cv2.imwrite(A + f'dye-{n}.png', cv2.GaussianBlur(m, (0, 0), .8))
go('ranger', 24, 85, 32, 18, cut=[[(222, 62), (292, 55), (290, 128), (262, 146), (232, 130)]])
go('tinker', 88, 135, 34, 15, [(20, 130), (250, 130), (300, 600), (0, 600)])
go('monk', 3, 21, 112, 48, [(120, 110), (215, 120), (280, 200), (310, 345), (230, 350), (250, 480), (290, 600), (160, 640), (50, 580), (130, 440), (120, 350), (0, 360), (0, 260), (40, 150)], [[(128, 100), (153, 100), (153, 150), (138, 146)], [(150, 118), (200, 108), (195, 178), (165, 172)], [(92, 322), (240, 322), (240, 372), (150, 378), (150, 425), (70, 425)]])
# the dancing cut-outs (tools/build_rig.py)
def rig(n, lo, hi, smin, vmin, keep, cut=()):
    im = cv2.imread(A + f'rig-{n}.webp', cv2.IMREAD_UNCHANGED); h, s, v = [c.astype(int) for c in cv2.split(cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV))]; m = ((h >= lo) & (h <= hi) & (s >= smin) & (v >= vmin) & (im[..., 3] > 60)).astype(np.uint8) * 255; R = np.zeros_like(m)
    for k in keep: cv2.rectangle(R, k[:2], k[2:], 255, -1)
    for k in cut: cv2.rectangle(R, k[:2], k[2:], 0, -1)
    m &= R; m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) & R; cnt, lab, st, _ = cv2.connectedComponentsWithStats(m); m[np.isin(lab, [i for i in range(1, cnt) if st[i, 4] < 60])] = 0; cv2.imwrite(A + f'dye-rig-{n}.png', cv2.GaussianBlur(m, (0, 0), .8))
rig('ranger', 24, 85, 30, 14, [(0, 0, 518, 520), (520, 0, 660, 200)], [(222, 62, 296, 140)])

# The Monk and the Tinker are marked by hand, so no cloth is ever skipped. Red = main cloth, green = second cloth (sash wrap, patches), which takes a deeper shade.
def cloth(n, areas, holes, second, tight=()):
    im = cv2.imread(A + f'rig-{n}.webp', cv2.IMREAD_UNCHANGED); f = cv2.GaussianBlur(im[..., :3], (0, 0), 1.6).astype(int); m = np.zeros(im.shape[:2], np.uint8)
    for p in areas: cv2.fillPoly(m, [np.int32(p)], 255)
    for p in tight: q = np.zeros_like(m); cv2.fillPoly(q, [np.int32(p)], 255); q[f[..., 0] < f[..., 2] + 4] = 0; m |= cv2.morphologyEx(q, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    for h in holes:
        if len(h) == 3 and not isinstance(h[0], tuple): cv2.circle(m, h[:2], h[2], 0, -1)
        else: cv2.fillPoly(m, [np.int32(h)], 0)
    two = second(f, m); a = cv2.GaussianBlur(np.where(two, 0, m).astype(np.uint8), (0, 0), .7); b = cv2.GaussianBlur(np.where(two, m, 0).astype(np.uint8), (0, 0), .7)
    cv2.imwrite(A + f'dye-rig-{n}.png', np.dstack([np.zeros_like(a), b, a]))
down = lambda p, d=100: [(x, y + d) for x, y in p]
def teal(f, m): t = ((f[..., 0] > f[..., 2] - 6) & (m > 0)).astype(np.uint8) * 255; return cv2.medianBlur(t, 9) > 0
sleeve = [(518, 0), (562, 0), (676, 16), (680, 28), (664, 33), (656, 48), (654, 62), (666, 70), (661, 86), (560, 96), (518, 96)]
cloth('monk', [[(153, 128), (200, 128), (222, 123), (230, 106), (234, 114), (240, 145), (250, 172), (258, 189), (268, 172), (280, 146), (286, 110), (296, 110), (302, 122), (330, 128), (366, 130), (366, 145), (353, 175), (346, 225), (340, 250), (340, 272), (328, 283), (300, 290), (250, 293), (192, 283), (178, 270), (174, 226), (168, 180), (153, 145)],
    [(206, 338), (226, 336), (284, 330), (322, 324), (342, 328), (354, 343), (370, 348), (382, 368), (412, 383), (416, 402), (434, 424), (426, 425), (405, 423), (385, 432), (365, 450), (348, 477), (317, 487), (318, 502), (295, 509), (270, 518), (222, 518), (219, 484), (204, 484), (198, 490), (180, 481), (165, 462), (140, 441), (118, 424), (84, 425), (86, 416), (100, 396), (125, 373), (145, 368), (152, 358)], sleeve, down(sleeve)],
    [[(150, 300), (214, 300), (213, 325), (206, 350), (200, 371), (180, 374), (155, 363), (150, 340)], [(280, 316), (308, 316), (306, 345), (303, 380), (306, 440), (307, 470), (288, 481), (284, 463), (274, 457), (276, 420), (280, 380), (283, 345)], [(302, 328), (319, 326), (324, 360), (335, 415), (321, 422), (312, 435), (306, 431), (308, 380)]], teal)
patch = [[(192, 143), (201, 146), (200, 160), (192, 158)], [(196, 169), (217, 169), (217, 182), (196, 182)], [(199, 214), (208, 212), (222, 238), (203, 246)], [(145, 440), (166, 410), (183, 420), (164, 457)], [(346, 404), (358, 396), (383, 420), (374, 437)], [(530, 8), (563, 8), (563, 47), (530, 47)], [(577, 19), (613, 24), (610, 39), (580, 37)], [(579, 121), (605, 126), (600, 141), (580, 136)]]
def patches(f, m): q = np.zeros_like(m); [cv2.fillPoly(q, [np.int32(p)], 255) for p in patch]; return q > 0
arm = [(518, 0), (562, 0), (644, 20), (640, 32), (637, 46), (641, 75), (625, 80), (572, 82), (557, 94), (518, 94)]
cloth('tinker', [[(188, 142), (212, 143), (228, 130), (238, 125), (237, 138), (233, 143), (232, 185), (236, 200), (233, 235), (229, 270), (224, 285), (231, 306), (200, 305), (196, 298), (182, 285), (186, 262), (180, 224), (190, 215), (197, 195), (197, 165)],
    [(283, 125), (295, 134), (312, 145), (330, 143), (322, 162), (320, 195), (335, 226), (330, 255), (334, 285), (322, 301), (290, 306), (295, 280), (286, 265), (287, 230), (286, 180), (288, 150), (282, 142)],
    [(204, 352), (222, 347), (214, 366), (205, 387), (188, 414), (169, 442), (157, 470), (150, 488), (136, 481), (115, 462), (113, 450), (130, 422), (145, 398), (160, 377), (196, 371)],
    [(300, 346), (328, 343), (337, 357), (346, 371), (360, 379), (377, 400), (397, 425), (408, 445), (399, 472), (391, 476), (376, 455), (371, 445), (349, 420), (329, 396), (311, 371)], arm, down(arm)],
    [(212, 196, 5), (305, 196, 5), (220, 242, 5), (219, 266, 5), (215, 290, 5), (204, 364, 5), (534, 60, 5), (534, 160, 5)], patches,
    [[(204, 474), (225, 443), (240, 423), (258, 409), (274, 416), (292, 445), (314, 472), (300, 480), (268, 484), (258, 442), (252, 484), (225, 482)], [(296, 330), (305, 320), (326, 312), (328, 326), (324, 340), (300, 340)], [(202, 322), (214, 322), (212, 340), (202, 340)]])
