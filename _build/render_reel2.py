"""Render a v2 process reel: extract clip frames, capture promo/reel2.html frame by frame on the GPU, encode, mix, whistle-check.
Usage: python _build/render_reel2.py <smoothie|toast> [--preview]   (needs _tools/serve.py on :8799)
Output: _video/reel2_<v>_final.mp4 (1080x1920) + videos/reel2-<v>.mp4 (720x1280 web) + videos/reel2-<v>.jpg"""
import json, pathlib, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FFB = r"D:\FaithStudio\tools\ffmpeg-9.0.2-essentials_build\bin"; FF = FFB + r"\ffmpeg.exe"
VPY = r"D:\FaithStudio\pipeline\.venv\Scripts\python.exe"
BED = {"smoothie": pathlib.Path(r"C:\Users\Owner\summit-web-services\videos\_music\salon_s31.wav"),
       "toast": ROOT / "_video/promo_juice/bed.wav"}          # the café bed with its bell tones already notched
CLIPS = {"smoothie": ["s1", "s2", "s3", "s4"], "toast": ["u1", "u2", "u3", "u4"]}
v = sys.argv[1]; preview = "--preview" in sys.argv
FPS = 30
for c in CLIPS[v]:   # source frames for the page (24 fps)
    d = ROOT / "_video/v2/frames" / c
    if not d.exists():
        d.mkdir(parents=True)
        subprocess.run([FF, "-v", "error", "-i", str(ROOT / f"_video/v2/clips/{c}.mp4"), "-vf", "fps=24,scale=1080:1920:flags=lanczos", "-q:v", "2", str(d / "f%04d.jpg")], check=True)
work = ROOT / "_video/v2" / f"reel_{v}"; frames = work / "frames"
shutil.rmtree(frames, ignore_errors=True); frames.mkdir(parents=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    pg = b.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:8799/pitch-lolo-juice/promo/reel2.html?v={v}", wait_until="networkidle")
    pg.wait_for_function("window.READY === true", timeout=60000)
    dur = pg.evaluate("window.DUR")
    times = [.6, 2.0, 4.5, 8.0, 11.5, 15.0, dur - .5] if preview else [i / FPS for i in range(int(dur * FPS))]
    for i, t in enumerate(times):
        pg.evaluate(f"window.seek({t})")
        pg.screenshot(path=str(frames / f"f{i:05d}.jpg"), type="jpeg", quality=93)
    b.close()
print(v, len(times), "frames, errors:", errs or "none")
if preview:
    sys.exit()
silent = work / "silent.mp4"
subprocess.run([FF, "-y", "-v", "error", "-framerate", str(FPS), "-i", str(frames / "f%05d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(silent)], check=True)
shutil.copy(BED[v], work / "bed.wav")
(work / "mix.json").write_text(json.dumps({"total": dur, "bed": {"src": "bed.wav", "offset": 0, "gain": 1.0, "fade_out": 1.8}, "fx": []}))
(work / "renders").mkdir(exist_ok=True)
final = ROOT / "_video" / f"reel2_{v}_final.mp4"
r = subprocess.run([VPY, "-I", r"C:\Users\Owner\summit-web-services\videos\_build\promo_mix.py", str(work), str(silent), str(final)], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip()[-300:])
w = subprocess.run([VPY, r"C:\video production\collage_lab\whistle_check.py", str(final)], capture_output=True, text=True)
print(w.stdout.strip()[-300:])
web = ROOT / "videos" / f"reel2-{v}.mp4"
subprocess.run([FF, "-y", "-v", "error", "-i", str(final), "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-crf", "23", "-maxrate", "2600k",
                "-bufsize", "5200k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(web)], check=True)
subprocess.run([FF, "-y", "-v", "error", "-ss", "1.2", "-i", str(final), "-frames:v", "1", "-vf", "scale=720:1280", "-q:v", "3", str(ROOT / "videos" / f"reel2-{v}.jpg")], check=True)
print("done", final.name, web.name)
