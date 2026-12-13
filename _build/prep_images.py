"""Turn the photos pulled from lolojuicebreck.com + its Instagram feed into web images.
Each output gets a large (1600 px) and small (800 px) WebP. Run: python _build/prep_images.py"""
import pathlib
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src_media"
OUT = ROOT / "img"
OUT.mkdir(exist_ok=True)

# name -> (source file, crop box as fractions (l, t, r, b) or None)
IMAGES = {
    "hero-mean-green": ("0e3f5e_3a54f714b088467b812ef720040c9552.jpg", None),
    "mean-green":      ("ig/ig17.jpg", None),
    "detox-green":     ("ig/ig7.jpg", None),
    "beet-me-up":      ("ig/ig15.jpg", None),
    "lemonhead":       ("ig/ig22.jpg", None),
    "sunrise":         ("ig/ig28.jpg", None),
    "shots-row":       ("ig/ig9.jpg", None),
    "shots-ginger":    ("0e3f5e_f6e49726ab644862adc1fe93b02b31fd.jpg", None),
    "shot-green":      ("0e3f5e_015db3bb7b034f1a968fe0b5e1a5576a.jpg", None),
    "oj-glass":        ("0e3f5e_4fb27b49304e40779550759d0211c292.jpg", None),
    "smoothie-pine":   ("0e3f5e_7455066b77474fbcb996de06b32b94ff.jpg", None),
    "smoothie-pine2":  ("ig/ig21.jpg", None),
    "bowl-beyond":     ("0e3f5e_6bb2ea2f5f2c44999a4c8baeb6f52129.jpg", (0, .045, 1, .955)),
    "bowl-outback":    ("ig/ig13.jpg", None),
    "bowl-contest":    ("ig/ig1.jpg", None),
    "toast-summit":    ("0e3f5e_fe72d810087642049d25b1b5eacfa554.jpg", None),
    "toast-kensho":    ("ig/ig2.jpg", None),
    "greens-box":      ("0e3f5e_42c3dda7423247c1acd2abde61a0c486.jpg", None),
    "greens-georgian": ("ig/ig3.jpg", None),
    "energy-balls":    ("0e3f5e_c8fdb8faa84249a2b6cf69665df63603.jpg", None),
    "custom-juices":   ("ig/ig29.jpg", None),
    # Instagram wall
    "ig-sunrise":      ("ig/ig4.jpg", None),
    "ig-cooler":       ("ig/ig5.jpg", None),
    "ig-strawberry":   ("ig/ig6.jpg", None),
    "ig-hydrator":     ("ig/ig11.jpg", None),
    "ig-wellness":     ("ig/ig14.jpg", None),
    "ig-window":       ("ig/ig16.jpg", None),
    "ig-gym":          ("ig/ig19.jpg", None),
    "ig-watermelon":   ("ig/ig20.jpg", None),
    "ig-bananas":      ("ig/ig23.jpg", None),
    "ig-fridge":       ("ig/ig24.jpg", None),
    "ig-quote":        ("ig/ig25.jpg", None),
    "ig-11-years":     ("ig/ig30.jpg", None),
}

for name, (src, crop) in IMAGES.items():
    im = ImageOps.exif_transpose(Image.open(SRC / src)).convert("RGB")
    if crop:
        w, h = im.size
        im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    for suffix, size in (("", 1600), ("-s", 800)):
        c = im.copy()
        c.thumbnail((size, size), Image.LANCZOS)
        c.save(OUT / f"{name}{suffix}.webp", "WEBP", quality=80, method=6)
    print(f"{name:18s} {im.size}")
