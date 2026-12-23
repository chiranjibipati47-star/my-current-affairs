#!/usr/bin/env python3
"""Make one small card picture: python3 tools/addpic.py SOURCE img/NAME.webp [focus 0-100]
Wide pictures are cut to 3:2 and tall ones to 4:5. Focus is how far down (or across) the cut sits. Prints width and height."""
import sys
from PIL import Image, ImageOps
src, out, focus = sys.argv[1], sys.argv[2], int((sys.argv[3:] or [50])[0]) / 100
im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
size = (400, 500) if im.height > im.width else (720, 480)
im = ImageOps.fit(im, size if im.width >= size[0] * .6 else (im.width, im.width * size[1] // size[0]), Image.LANCZOS, centering=(focus, focus))
for q in (72, 62, 52, 42, 32):
    im.save(out, "WEBP", quality=q, method=6)
    if len(open(out, "rb").read()) <= 45000: break
print(im.width, im.height)
