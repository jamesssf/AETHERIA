"""Cuts the near side of the boat (hull below the rail, plus the oar and tiller) into its own layer, so a sailor can sit between the two."""
from PIL import Image, ImageDraw, ImageChops
b = Image.open('assets/travel-boat.png').convert('RGBA'); w, h = b.size; k = 4
m = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(m)
rail = [(0, 369), (43, 369), (60, 381), (80, 392), (105, 401), (150, 410.5), (200, 419.5), (250, 425.5), (300, 428), (350, 428.5), (400, 427), (450, 422.5), (500, 413.5), (550, 400.5), (600, 382.5), (640, 360), (652, 350), (w, 350)]
for poly in (rail + [(w, h), (0, h)], [(103, 372), (121, 356), (135, 360), (127, 404), (100, 404)], [(103, 372), (188, 355), (196, 358), (195, 367), (110, 384)]):
    d.polygon([(x * k, y * k) for x, y in poly], fill=255)
b.putalpha(ImageChops.multiply(b.getchannel('A'), m.resize((w, h), Image.LANCZOS))); b.save('assets/travel-boat-front.png')
