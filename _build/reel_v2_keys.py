"""Draw the keyframes for the v2 process reels with local Z-Image Turbo, then a storyboard sheet for review.
Run with the FaithStudio venv:  D:/FaithStudio/pipeline/.venv/Scripts/python.exe _build/reel_v2_keys.py [seed ...]
Writes _video/v2/keys/<id>_s<seed>.png and _video/v2/storyboard_<seed>.jpg"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, r"D:\FaithStudio\pipeline")
import comfy  # noqa: E402

C = json.loads((ROOT / "_build" / "reel_v2.json").read_text(encoding="utf-8"))
seeds = [int(s) for s in sys.argv[1:]] or [7]
K = ROOT / "_video" / "v2" / "keys"; K.mkdir(parents=True, exist_ok=True)
comfy.wait_alive(600)
shots = [(r, s) for r, lst in C["reels"].items() for s in lst]
for seed in seeds:
    for reel, s in shots:
        out = K / f'{s["id"]}_s{seed}.png'
        if not out.exists():
            comfy.run(comfy.zimage(C["style"] + s["key"] + C["tail"], seed, 768, 1344, prefix="lolo_v2"), out)
            print("KEY", s["id"], seed, flush=True)
    # storyboard: one row per reel, kinetic text under each frame
    W, H = 300, 525
    rows = list(C["reels"].items())
    sheet = Image.new("RGB", (W * 5 + 40, (H + 90) * len(rows) + 20), (245, 251, 242))
    d = ImageDraw.Draw(sheet)
    try:
        f = ImageFont.truetype("arialbd.ttf", 22); f2 = ImageFont.truetype("arial.ttf", 15)
    except OSError:
        f = f2 = ImageFont.load_default()
    for ri, (reel, lst) in enumerate(rows):
        y = 10 + ri * (H + 90)
        for i, s in enumerate(lst):
            im = Image.open(K / f'{s["id"]}_s{seed}.png').convert("RGB").resize((W, H))
            x = 20 + i * W
            sheet.paste(im, (x, y))
            d.text((x + 6, y + H + 6), f'{s["id"]}  "{" ".join(s["text"])}"', fill=(16, 55, 42), font=f)
            d.text((x + 6, y + H + 36), s["motion"][:44] + "...", fill=(85, 112, 100), font=f2)
    out = ROOT / "_video" / "v2" / f"storyboard_{seed}.jpg"
    sheet.save(out, quality=88)
    print("SHEET", out, flush=True)
