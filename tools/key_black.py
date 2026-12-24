"""Cut glowing art off a black background (keeps the glow see-through): key_black.py in.jpg out.png cx cy half   (fractions of width)"""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1]).astype(np.float32); H, W = im.shape[:2]; cx, cy, hf = [float(a) * W for a in sys.argv[3:6]]
v = im.max(axis=2); m = cv2.morphologyEx((v > 95).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
solid = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6); glow = np.clip((v - 7) / 120, 0, 1)
f = im / 255; g = f.mean(axis=2, keepdims=True); rich = np.clip(g + (f - g) * 1.75, 0, 1) ** 1.45 * 255   # deeper color, so it reads when small
a = np.maximum(solid, glow * .95); col = np.where(solid[..., None] > .5, rich, np.clip(im / np.maximum(glow, .05)[..., None], 0, 255) * .75 + 60)
x0, y0, n = int(cx - hf), int(cy - hf), int(2 * hf); pad = 200
P = lambda z: cv2.copyMakeBorder(z, pad, pad, pad, pad, cv2.BORDER_CONSTANT)[y0 + pad:y0 + pad + n, x0 + pad:x0 + pad + n]
a, col = P(a), P(np.clip(col, 0, 255)); S = 560
a = cv2.resize(a, (S, S), interpolation=cv2.INTER_AREA); col = cv2.resize(col, (S, S), interpolation=cv2.INTER_AREA)
body = cv2.resize(P(solid), (S, S), interpolation=cv2.INTER_AREA); sh = np.clip(cv2.GaussianBlur(body, (0, 0), 8) * 1.4, 0, 1) * .8   # soft dark edge, so pale gold reads on bright grass
A = a + sh * (1 - a); out = (col * a[..., None] + np.array([38, 16, 26]) * (sh * (1 - a))[..., None]) / np.maximum(A, 1e-3)[..., None]
cv2.imwrite(sys.argv[2], np.dstack([out.clip(0, 255), A * 255]).astype(np.uint8)); print(im.shape)
