"""GPU screenshots of the concept site at key scroll points + JS error check.
Usage: python _build/shoot.py [--mobile]   (needs _tools/serve.py running on :8799)"""
import pathlib, sys
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(__file__).resolve().parent.parent / "_shots"; OUT.mkdir(exist_ok=True)
mob = "--mobile" in sys.argv
URL = "http://127.0.0.1:8799/pitch-lolo-juice/"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 390, "height": 844} if mob else {"width": 1440, "height": 900}, device_scale_factor=1)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("console: " + m.text) if m.type in ("error", "warning") else None)
    tag = "m" if mob else "d"
    pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(700)
    pg.screenshot(path=str(OUT / f"{tag}00_loader.png"))
    pg.wait_for_function("!document.getElementById('loader')", timeout=20000); pg.wait_for_timeout(1800)
    pg.screenshot(path=str(OUT / f"{tag}01_hero.png"))
    marks = pg.evaluate("""() => ScrollTrigger.getAll().filter(s => s.pin).map(s => ({c: s.trigger.className, s: s.start, e: s.end}))""")
    print(marks, pg.evaluate("document.documentElement.className"))
    lab = next(m for m in marks if "lab" in m["c"]); bw = next(m for m in marks if "bowls" in m["c"])
    shots = [(f"1{k}_lab", lab["s"] + (lab["e"] - lab["s"]) * k / 3 + (3 if k == 0 else -3)) for k in range(4)]
    shots += [("20_extras", "#extras"), ("21_shots", "#shots"), ("22_smoothies", "#smoothies")]
    shots += [("23_bowls_a", bw["s"] + 5), ("23_bowls_b", (bw["s"] + bw["e"]) / 2)]
    shots += [("24_toasts", "#toasts"), ("25_greens", "#greens"), ("26_other", "#other"), ("27_custom", "#custom"),
              ("28_reviews", "#reviews"), ("29_visit", "#visit"), ("30_foot", ".foot")]
    for name, y in shots:
        if isinstance(y, str):
            y = pg.evaluate(f"document.querySelector('{y}').getBoundingClientRect().top + scrollY - 40")
        pg.evaluate(f"window.scrollTo(0, {y})"); pg.wait_for_timeout(1900)
        pg.screenshot(path=str(OUT / f"{tag}{name}.png"))
    print("errors:", errs[:8] or "none")
    b.close()
