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
rig('tinker', 88, 135, 34, 15, [(0, 120, 518, 520), (520, 0, 720, 210)])
rig('monk', 3, 21, 150, 104, [(130, 105, 390, 285), (90, 385, 430, 520), (520, 0, 655, 210)], [(150, 300, 215, 372)])
