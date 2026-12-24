import asyncio, sys, io, os
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1200, 'height': 960}); await pg.goto('file://' + os.path.abspath(sys.argv[1])); im = Image.open(io.BytesIO(await pg.screenshot(omit_background=True))); await b.close()
        im = im.crop(im.getbbox()); im.thumbnail((900, 800)); im.save(sys.argv[2]); print(im.size)
asyncio.run(main())
