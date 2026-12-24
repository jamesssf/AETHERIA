"""Cut art off a flat green background: key_green.py in.jpg out.png width [left-trim-px]"""
import sys, cv2, numpy as np
from PIL import Image, ImageOps
im = np.array(ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')).astype(np.float32); r, g, b = im[..., 0], im[..., 1], im[..., 2]
ex = g - np.maximum(r, b); a = 1 - np.clip((ex - 22) / 150, 0, 1); a = np.where(a < .06, 0, a)
bg = np.array([4, 250, 2], np.float32); col = np.clip((im - bg * (1 - a[..., None])) / np.maximum(a, .08)[..., None], 0, 255)
col[..., 1] = np.minimum(col[..., 1], np.maximum(col[..., 0], col[..., 2]) * (1 + .04 * (a > .98)))   # no green left on the edges
if len(sys.argv) > 4: a[:, :int(sys.argv[4])] = 0
ys, xs = np.where(a > .3); q = np.dstack([col, a * 255])[ys.min() - 4:ys.max() + 4, max(0, xs.min() - 4):xs.max() + 4]
pm = np.dstack([q[..., :3] * q[..., 3:] / 255, q[..., 3]]); w = int(sys.argv[3]); pm = cv2.resize(pm, (w, round(w * q.shape[0] / q.shape[1])), interpolation=cv2.INTER_AREA)
out = np.dstack([pm[..., :3] / np.maximum(pm[..., 3:] / 255, 1e-3), pm[..., 3]]).clip(0, 255).astype(np.uint8); Image.fromarray(out).save(sys.argv[2]); print(out.shape)
