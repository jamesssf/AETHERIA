"""Takes the green-hooded apprentice out of the story paintings, so the player's own character can stand there instead (HEROES in js/game.js).
Needs torch and the LaMa repair model (big-lama.pt from github.com/enesmsahin/simple-lama-inpainting). Usage: paint_out.py path/to/big-lama.pt"""
import sys, cv2, numpy as np, torch
JOBS = {   # name: (window x, y, w, h), offset of the shapes, polygons, thick lines (x1, y1, x2, y2, width), circles
 'intro-6': ((330, 480, 976, 864), (600, 620), [[(160,100),(225,88),(290,125),(296,220),(312,290),(362,390),(350,436),(296,425),(298,560),(318,612),(300,640),(230,690),(-60,690),(-60,600),(60,585),(95,505),(15,515),(12,440),(72,370),(78,300),(108,215),(155,200)]], [], []),
 'travel-1-leave': ((1400, 420, 800, 800), (1650, 700), [[(92,34),(152,34),(186,68),(222,150),(284,255),(262,284),(200,276),(206,346),(96,346),(84,262),(36,186),(24,150),(84,116)]], [(38, 60, 84, 338, 30)], [(38, 42, 60)]),
 'travel-2-leave': ((760, 406, 1096, 944), (1050, 500), [[(188,140),(232,122),(342,176),(350,265),(402,296),(406,420),(446,556),(440,606),(384,620),(394,712),(330,745),(300,775),(140,790),(150,735),(166,700),(190,640),(180,482),(160,440),(164,372),(118,370),(52,306),(56,281),(143,281),(143,208),(180,218)]], [(70, 648, 210, 430, 40), (318, 275, 425, 128, 46)], [(425, 128, 98)]),
}
TOUCH = {'travel-2-leave': [(1330, 676, 56), (1130, 782, 20)]}   # little leftovers, taken out in a second pass
net = torch.jit.load(sys.argv[1], map_location='cpu').eval()
for name, ((x, y, w, h), (ox, oy), polys, lines, circles) in JOBS.items():
    im = cv2.imread(f'art-src/{name}.jpg'); m = np.zeros(im.shape[:2], np.uint8)
    for q in polys: cv2.fillPoly(m, [np.int32([(a + ox, b + oy) for a, b in q])], 255)
    for a, b, c, d, t in lines: cv2.line(m, (a + ox, b + oy), (c + ox, d + oy), 255, t)
    for a, b, r in circles: cv2.circle(m, (a + ox, b + oy), r, 255, -1)
    for go in range(2 if name in TOUCH else 1):
        if go:
            m[:] = 0; [cv2.circle(m, (a, b), r, 255, -1) for a, b, r in TOUCH[name]]
        k = 1 if name == 'travel-1-leave' else 2; win = im[y:y+h, x:x+w]; mw = m[y:y+h, x:x+w]; W, H = w // k // 8 * 8, h // k // 8 * 8
        a = cv2.resize(cv2.cvtColor(win, cv2.COLOR_BGR2RGB), (W, H), interpolation=cv2.INTER_AREA); b = (cv2.resize(mw, (W, H)) > 0).astype(np.float32)
        with torch.no_grad(): out = net(torch.from_numpy(a.astype(np.float32) / 255).permute(2, 0, 1)[None], torch.from_numpy(b)[None, None])
        out = cv2.resize((out[0].permute(1, 2, 0).numpy().clip(0, 1) * 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_CUBIC)[..., ::-1]
        soft = cv2.GaussianBlur(mw, (0, 0), 2)[..., None] / 255.; im[y:y+h, x:x+w] = (win * (1 - soft) + out * soft).round().astype(np.uint8)
    if name == 'travel-1-leave':   # under the boom the repair guesses more sail; there should be open water, so borrow some from beside the boat
        q = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(q, [np.int32([(1676, 886), (1890, 855), (1890, 978), (1835, 961), (1682, 919)])], 255); q = cv2.GaussianBlur(q, (0, 0), 2)[..., None] / 255.; im = (im * (1 - q) + np.roll(im, -380, axis=1) * q).round().astype(np.uint8)
    cv2.imwrite(f'assets/{name}.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 90]); print(name)
