"""Cut out the generated art: remove the white background, trim to the object, save transparent WebP.
Run with the rembg venv:  C:/Users/Owner/.venvs/rembg/Scripts/python.exe _build/prep_art.py [id-filter]
_art_raw/<id>_s<seed>.png -> art/<id>.webp (max 1200 px) + art/<id>-s.webp (600 px)"""
import pathlib, re, sys
from PIL import Image
from rembg import new_session, remove

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "_art_raw", ROOT / "art"
OUT.mkdir(exist_ok=True)
only = sys.argv[1] if len(sys.argv) > 1 else ""
session = new_session("isnet-general-use")

for f in sorted(RAW.glob("*.png")):
    name = re.sub(r"_s\d+$", "", f.stem)
    if only and only not in name:
        continue
    cut = remove(Image.open(f).convert("RGB"), session=session, post_process_mask=True)
    a = cut.getchannel("A").point(lambda v: 0 if v < 10 else v)   # drop faint halo pixels
    cut.putalpha(a)
    box = a.getbbox()
    if not box:
        print("EMPTY", name); continue
    pad = int(max(box[2] - box[0], box[3] - box[1]) * .03)
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(cut.width, box[2] + pad), min(cut.height, box[3] + pad))
    cut = cut.crop(box)
    for suffix, size in (("", 1200), ("-s", 600)):
        c = cut.copy(); c.thumbnail((size, size), Image.LANCZOS)
        c.save(OUT / f"{name}{suffix}.webp", "WEBP", quality=84, method=6, exact=False)
    print("CUT", name, cut.size, flush=True)
