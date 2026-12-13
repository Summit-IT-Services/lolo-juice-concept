"""Generate our own product art with local Z-Image Turbo (ComfyUI :8189).
Writes _art_raw/<id>_s<seed>.png and skips files that exist.
Run: python _build/gen_art.py [seed] [id-filter]"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, r"D:\FaithStudio\pipeline")
import comfy  # noqa: E402

P = json.loads((ROOT / "_build" / "art_prompts.json").read_text(encoding="utf-8"))
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 11
only = sys.argv[2] if len(sys.argv) > 2 else ""
out_dir = ROOT / "_art_raw"
out_dir.mkdir(exist_ok=True)
comfy.wait_alive(600)
for it in P["items"]:
    if only and only not in it["id"]:
        continue
    out = out_dir / f'{it["id"]}_s{seed}.png'
    if out.exists():
        continue
    text = P[it["s"] + "_style"] + it["p"] + P["tail"]
    w, h = (1024, 1024)
    comfy.run(comfy.zimage(text, seed, w, h, prefix="lolo"), out)
    print(("IMG " if out.exists() else "MISSING ") + it["id"], flush=True)
print("ALL_ART_DONE", flush=True)
