"""Animate the picked v2 keyframes with local LTX (one GPU job at a time), same settings as the studio pipeline.
Run with the FaithStudio venv:  D:/FaithStudio/pipeline/.venv/Scripts/python.exe -u _build/reel_v2_animate.py [ids...]
Writes _video/v2/clips/<id>.mp4 (skips clips that exist)."""
import json, os, pathlib, sys
sys.path.insert(0, r"D:\FaithStudio\pipeline")
import comfy  # noqa: E402

R = pathlib.Path(__file__).resolve().parent.parent
C = json.loads((R / "_build/reel_v2.json").read_text(encoding="utf-8"))
PICK = json.loads((R / "_build/reel_v2_picks.json").read_text())
OUT = R / "_video/v2/clips"; OUT.mkdir(parents=True, exist_ok=True)
FPS, SEC = 24, 4
PHYS = (" Real-world physics: objects have weight and fall with gravity; water and liquids splash, pour and settle naturally; "
        "fruit, bread and glass stay solid and keep their shape and size; hands hold objects firmly and never pass through them; "
        "nothing appears, vanishes or floats unless described.")
STYLE = " Commercial food footage for a juice bar, photorealistic, crisp focus, bright soft daylight, smooth natural motion."
only = set(sys.argv[1:])
comfy.wait_alive(600)
for lst in C["reels"].values():
    for s in lst:
        if (only and s["id"] not in only) or s.get("still"):
            continue
        dest = OUT / f'{s["id"]}.mp4'
        if dest.exists():
            continue
        key = R / f'_video/v2/keys/{s["id"]}_s{PICK[s["id"]]}.png'
        name = comfy.upload_image(key, f'lolo_v2_{s["id"]}.png')
        wf = comfy.ltx_i2v(name, s["motion"] + STYLE + PHYS, int(os.environ.get("SEED", 11)), width=720, height=1280, frames=comfy.ltx_frames(SEC, FPS),
                           fps=FPS, prefix=f'lolo_v2_{s["id"]}', modality=3.0)
        comfy.run(wf, dest)
        print("CLIP", s["id"], dest.stat().st_size // 1024, "KB", flush=True)
print("ALL_CLIPS_DONE", flush=True)
