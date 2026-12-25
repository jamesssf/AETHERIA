"""Moving parts for the world map and land maps. Reads the untouched maps in art-src/, writes cut-outs and maps with those parts painted away."""
import os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/assets/'; F = np.float32; K = 1.5; G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); rng = np.random.default_rng(3)
def save(n, c, a): cv2.imwrite(A + n + '.webp', np.dstack([c.astype(F), a.astype(F)]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
def erase(im, hub, r, angs=(45, 135, 225, 315)):   # paint a mill's drawn sails away; the turning ones go on top
    m = np.zeros(im.shape[:2], np.uint8); h = np.array(hub) * K; r *= K
    for t in np.radians(angs): d = np.array([np.cos(t), np.sin(t)]); cv2.line(m, tuple((h + d * r * .1).astype(int)), tuple((h + d * r * 1.02).astype(int)), 255, max(5, int(r * .42)))
    y0, y1, x0, x1 = [int(v) for v in (h[1] - r * 1.6, h[1] + r * 1.6, h[0] - r * 1.6, h[0] + r * 1.6)]; s = np.s_[max(0, y0):y1, max(0, x0):x1]
    f = cv2.inpaint(im[s], m[s], 4, cv2.INPAINT_TELEA).astype(F); f += (rng.normal(0, 3.2, f.shape[:2]))[..., None]; w = (G(m[s].astype(F), 1) / 255)[..., None]; im[s] = (im[s] * (1 - w) + f * w).clip(0, 255).astype(np.uint8)
def disc(m, name, cx, cy, rx, ry, M=460):          # a whirl, flattened to a circle so it can spin; its own shading is evened out first
    im = cv2.imread(f'{A}map-{m}.jpg'); v, h = np.mgrid[-1:1:M * 1j, -1:1:M * 1j].astype(F); d = cv2.remap(im, ((cx + h * rx) * K).astype(F), ((cy + v * ry) * K).astype(F), cv2.INTER_CUBIC).astype(F); r = np.hypot(h, v)
    low = G(d, M * .16); d = d - low + low.mean((0, 1)) * .55 + low * .45; save(name, d, 255 * np.clip((1 - r) / .28, 0, 1))
wd = cv2.imread(R + '/art-src/map-world.jpg'); src = wd.copy()
# ---- the floating isle
P = [(470,243),(478,222),(490,215),(500,212),(500,196),(512,196),(517,226),(521,200),(517,170),(523,148),(540,139),(554,143),(562,125),(579,109),(592,117),(598,139),(606,128),(618,116),(623,102),(640,103),(656,128),(666,145),(657,157),(640,152),(625,150),(614,160),(625,172),(652,178),(666,190),(667,210),(674,209),(684,220),(690,232),(701,242),(695,262),(686,292),(676,307),(664,312),(663,400),(650,400),(650,318),(640,338),(626,352),(614,352),(628,372),(626,385),(604,405),(611,384),(609,366),(600,354),(591,383),(577,374),(560,364),(550,346),(550,404),(535,404),(535,337),(520,325),(503,318),(494,300),(484,290),(476,262)]
m = np.zeros(wd.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(np.array(P) * K)], 255); gc = np.full(m.shape, cv2.GC_BGD, np.uint8); gc[cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_PR_FGD; gc[cv2.erode(m, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
s = np.s_[100:660, 640:1130]; g = gc[s].copy(); cv2.grabCut(src[s], g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); fg = np.isin(g, (1, 3)).astype(np.uint8) * 255
for x0, x1 in ((536, 550), (651, 663)): fg[int(265 * K) - 100:int(404 * K) - 100, int(x0 * K) - 640:int(x1 * K) - 640] = 255
n, lab, st, _ = cv2.connectedComponentsWithStats(fg); fg = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8) * 255
al = G(fg.astype(F), 1); fade = np.clip((404 * K - 100 - np.arange(fg.shape[0])) / 60, 0, 1)[:, None]; xs = (np.arange(fg.shape[1]) + 640) / K; wf = ((xs > 533) & (xs < 553) | (xs > 648) & (xs < 666))[None]; al = np.where(wf & (np.arange(fg.shape[0])[:, None] > 340 * K - 100), al * fade, al); isle = src.copy(); ln = np.int32(np.array([(690, 255), (668, 254), (650, 250), (628, 243), (604, 230), (585, 222)]) * K * 8); w = np.zeros(m.shape, np.uint8); cv2.polylines(w, [ln], False, 255, 11, cv2.LINE_AA, 3); ed = np.zeros(m.shape, np.uint8); cv2.polylines(ed, [ln], False, 255, 15, cv2.LINE_AA, 3)   # its bit of footpath rides on the isle
fadex = np.clip((695 * K - np.arange(m.shape[1])) / (45 * K), 0, 1)[None]
for q, c, o in ((ed, (20, 34, 58), .45), (w, (205, 238, 252), .72)): t = (q / 255. * o * fadex)[..., None]; isle = (isle * (1 - t) + np.array(c) * t).astype(np.uint8)
save('fx-isle', isle[s], al)
hole = np.zeros(m.shape, np.uint8); hole[s] = cv2.dilate(fg, np.ones((13, 13), np.uint8)); sm = cv2.resize(wd[60:700, 580:1190], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); hs = cv2.resize(hole[60:700, 580:1190], None, fx=.5, fy=.5) > 0
f = cv2.resize(cv2.inpaint(sm, hs.astype(np.uint8), 5, cv2.INPAINT_TELEA), (610, 640), interpolation=cv2.INTER_CUBIC).astype(F) + rng.normal(0, 4, (640, 610))[..., None]; w = G((hole[60:700, 580:1190] > 0).astype(F), 1.5)[..., None]; wd[60:700, 580:1190] = (wd[60:700, 580:1190] * (1 - w) + f * w).clip(0, 255)
# ---- cloud around it, and the spray where its water lands
def puff(n, x0, y0, x1, y1, lo, hi):
    c = src[int(y0 * K):int(y1 * K), int(x0 * K):int(x1 * K)].astype(F); h, w = c.shape[:2]; yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; e = np.clip((1 - (abs(xx) ** 3 + abs(yy) ** 3) ** (1 / 3)) / .3, 0, 1); a = np.clip((G(c.min(2), 1.2) - lo) / (hi - lo), 0, 1) * e; save(n, c * .6 + 246 * .4, a * 255)
puff('fx-wc1', 425, 215, 545, 312, 172, 215); puff('fx-wc2', 612, 262, 772, 342, 172, 215); puff('fx-wc3', 465, 365, 590, 430, 130, 205); puff('fx-wc4', 615, 360, 730, 425, 130, 205); puff('fx-wc5', 560, 455, 690, 550, 165, 215)
for h, r in (((131.5, 444), 20), ((83.4, 567.5), 23), ((470, 514.7), 19), ((509, 516), 20), ((554.6, 590), 23), ((232.5, 722.6), 26)): erase(wd, h, r)
gr = cv2.imread(R + '/art-src/map-greenreach.jpg')
def rebuild(im, tips, hub, tower, cap):   # big mills: paint out the sails, then restore the wall and roof they crossed. Points are in a close-up: 1.759 px per map unit from (120, 500)
    c = lambda p: (np.array(p, float) / 1.759 + [120, 500]) * K; hub = c(hub); src = im.copy().astype(F); arms = np.zeros(im.shape[:2], np.uint8); body = arms.copy()
    for t in tips: e = c(t); d = e - hub; L = np.hypot(*d); n = np.array([-d[1], d[0]]) / L; q = [hub + n * L * .1, hub + d * 1.12 + n * L * .25, hub + d * 1.12 - n * L * .25, hub - n * L * .1]; cv2.fillPoly(arms, [np.int32(q)], 255)
    cv2.circle(arms, tuple(hub.astype(int)), 12, 255, -1); T, C = np.int32(c(tower)), np.int32(c(cap)); cv2.fillPoly(body, [T, C], 255); hole = arms | (cv2.dilate(body, np.ones((7, 7), np.uint8)))
    x, y = hub.astype(int); s = np.s_[y - 150:y + 170, x - 170:x + 190]; out = im.astype(F); f = cv2.inpaint(im[s], hole[s], 5, cv2.INPAINT_TELEA).astype(F); f = f + rng.normal(0, 4, f.shape[:2])[..., None]
    back = im.astype(F); back[s] = f; new = back.copy(); lum = src.mean(2); X = np.tile(np.arange(im.shape[1], dtype=F), (im.shape[0], 1))
    for poly in (T, C):
        m = np.zeros_like(body); cv2.fillPoly(m, [poly], 255); inn = cv2.erode(m, np.ones((5, 5), np.uint8)); ok = (inn > 0) & (arms == 0); lo = np.percentile(lum[ok], 35); ok &= lum > lo; x0, x1 = poly[:, 0].min(), poly[:, 0].max(); u = (X - x0) / (x1 - x0); fit = np.stack([np.polyval(np.polyfit(u[ok], src[..., k][ok], 1), u) for k in range(3)], 2); fit += G(rng.normal(0, 14, m.shape).astype(F), 1.1)[..., None]
        w = (G(m.astype(F), .8) / 255)[..., None]; new = new * (1 - w) + fit * w; ink = np.zeros_like(m); cv2.polylines(ink, [poly], True, 255, 2, cv2.LINE_AA); w = (ink / 255. * .8)[..., None]; new = new * (1 - w) + np.array([32, 44, 62]) * w
    w = (G(arms.astype(F), .9) / 255)[..., None]; im[:] = (src * (1 - w) + new * w).clip(0, 255).astype(np.uint8)
rebuild(gr, [(75,50),(193,52),(193,173),(78,175)], (138,114), [(104,213),(162,213),(152,120),(116,120)], [(95,125),(97,105),(122,88),(145,92),(158,118),(150,128)])
rebuild(gr, [(540,103),(632,103),(628,217),(540,215)], (581,157), [(563,249),(627,249),(617,160),(575,160)], [(572,165),(574,145),(592,131),(612,140),(622,162)])
rebuild(gr, [(728,197),(840,200),(828,330),(717,322)], (774,262), [(752,363),(820,363),(812,268),(768,268)], [(765,270),(768,245),(788,232),(808,245),(817,268)])
rebuild(gr, [(290,290),(432,268),(443,450),(293,475)], (366,370), [(297,513),(388,513),(376,378),(305,378)], [(296,380),(300,350),(340,314),(368,335),(378,368),(372,382)])
for n, i in (('world', wd), ('greenreach', gr)): cv2.imwrite(f'{A}map-{n}.jpg', i, [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
disc('tidewild', 'fx-mapwhirl', 689, 213, 116, 48); disc('stormspire', 'fx-mapstorm', 981, 330, 104, 46)
