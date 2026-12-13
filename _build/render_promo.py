"""Render a LoLo promo reel frame by frame on the GPU, then mux a music bed mastered to -14 LUFS.
Usage: python _build/render_promo.py <juice|smoothie|bowls> [--preview]   (needs _tools/serve.py on :8799)
Output: _video/promo_<v>_final.mp4 (1080x1920 master) + promo_<v>_web.mp4 (720x1280 for the site) + poster jpg."""
import json, pathlib, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FFB = r"D:\FaithStudio\tools\ffmpeg-9.0.2-essentials_build\bin"
FF, VPY = FFB + r"\ffmpeg.exe", r"D:\FaithStudio\pipeline\.venv\Scripts\python.exe"
BEDS = {"juice": "bakery_s31.wav", "smoothie": "salon_s31.wav", "bowls": "bakery_s7.wav", "toast": "photo_s31.wav", "greens": "salon_s7.wav", "shots": "realestate_s31.wav"}
MUSIC = pathlib.Path(r"C:\Users\Owner\summit-web-services\videos\_music")
v = sys.argv[1]; preview = "--preview" in sys.argv
FPS = 30
work = ROOT / "_video" / f"promo_{v}"; frames = work / "frames"
shutil.rmtree(frames, ignore_errors=True); frames.mkdir(parents=True)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    pg = b.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(f"http://127.0.0.1:8799/pitch-lolo-juice/promo/?v={v}", wait_until="networkidle")
    pg.wait_for_function("window.READY === true", timeout=30000); pg.wait_for_timeout(500)
    dur = pg.evaluate("window.DUR")
    times = [1.0, 3.0, 5.2, 7.4, 9.6, 12.0, 14.0, dur - .4] if preview else [i / FPS for i in range(int(dur * FPS))]
    for i, t in enumerate(times):
        pg.evaluate(f"window.seek({t})")
        pg.screenshot(path=str(frames / f"f{i:05d}.jpg"), type="jpeg", quality=94)
    b.close()
print(v, len(times), "frames", "errors:", errs or "none")
if preview:
    sys.exit()

# picture
silent = work / "silent.mp4"
subprocess.run([FF, "-y", "-v", "error", "-framerate", str(FPS), "-i", str(frames / "f%05d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(silent)], check=True)
# sound: the bed, faded out, mastered by the studio mixer (-14 LUFS, true peak -1.5 dBTP)
shutil.copy(MUSIC / BEDS[v], work / "bed.wav")
(work / "mix.json").write_text(json.dumps({"total": dur, "bed": {"src": "bed.wav", "offset": 0, "gain": 1.0, "fade_out": 1.8}, "fx": []}))
(work / "renders").mkdir(exist_ok=True)
final = ROOT / "_video" / f"promo_{v}_final.mp4"
r = subprocess.run([VPY, "-I", r"C:\Users\Owner\summit-web-services\videos\_build\promo_mix.py", str(work), str(silent), str(final)], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip()[-400:])
web = ROOT / "videos" / f"promo-{v}.mp4"; web.parent.mkdir(exist_ok=True)
subprocess.run([FF, "-y", "-v", "error", "-i", str(final), "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-crf", "24", "-maxrate", "2200k",
                "-bufsize", "4400k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(web)], check=True)
subprocess.run([FF, "-y", "-v", "error", "-ss", "3.2", "-i", str(final), "-frames:v", "1", "-vf", "scale=720:1280", "-q:v", "3",
                str(ROOT / "videos" / f"promo-{v}.jpg")], check=True)
print("done", final.name, web.name)
