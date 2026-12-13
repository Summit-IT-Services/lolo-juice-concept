"""Build promo/index.html: a 1080x1920 stage for the LoLo promo reels (juice, smoothie, bowls).
Text stays inside the area TikTok / Reels / Shorts leave clear (y 288-1248, x 120-888).
Run: python _build/build_promo.py  then  python _build/render_promo.py <juice|smoothie|bowls>"""
import html, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "_build"))
import build as B  # noqa: E402  (rebuilds index.html too, which is harmless)

M, E = B.M, html.escape
J = M["juices"]
PICK = ["Mean Green", "Beet Me Up", "Sunrise"]
juices = [j for j in J["items"] if j["name"] in PICK]
SM = [("LoLo", "#ec5f86"), ("Mountain Trop", "#7a6fd6"), ("Emerald", "#5f9e3a"), ("Colorado", "#c2264f")]
sm_items = {x["name"]: x for x in M["smoothies"]["items"]}
bowls = M["bowls"]["items"]


def cut(name, cls, style=""):
    return f'<img class="{cls}" src="../art/{name}.webp" alt="" style="{style}">'


# fruit around the product, as (x, y, size px, rotation) in stage pixels
RING = [(930, 570, 150, 18), (1010, 1010, 140, -10), (990, 1660, 190, -12), (600, 1810, 160, 10), (230, 1520, 200, 14), (250, 1820, 130, -24)]

juice_html = ""
for k, j in enumerate(juices):
    fr = "".join(cut(B.FRUIT[ing], "fr", f"left:{RING[i][0]}px;top:{RING[i][1]}px;width:{RING[i][2]}px;--r:{RING[i][3]}deg")
                 for i, ing in enumerate(j["ing"][:6]))
    juice_html += f'''<div class="slide s{k}" style="--c:{j["color"]}">
  <div class="txt"><h2 class="name">{E(j["name"])}</h2><p class="ing">{E(", ".join(j["ing"]))}</p></div>
  <p class="price"><span class="num">{J["price"]}</span><span class="unit">12oz, cold-pressed</span></p>{fr}</div>'''

sm_html = ""
SM_FRUIT = {"LoLo": ["f-strawberry", "f-banana", "f-strawberry"], "Mountain Trop": ["f-blueberry", "f-pineapple", "f-banana"],
            "Emerald": ["f-spinach", "f-kale", "f-banana"], "Colorado": ["f-raspberry", "f-blueberry", "f-strawberry"]}
for k, (n, c) in enumerate(SM):
    x = sm_items[n]
    fr = "".join(cut(f, "fr", f"left:{RING[i][0]}px;top:{RING[i][1]}px;width:{RING[i][2]}px;--r:{RING[i][3]}deg") for i, f in enumerate(SM_FRUIT[n]))
    sm_html += f'''<div class="slide s{k}" style="--c:{c}"><div class="txt"><h2 class="name">{E(n)}</h2><p class="ing">{E(B.ing_text(x["ing"]))}</p></div>{fr}</div>'''

SHOT_ART = {"Wellness": "shot-wellness", "Turmeric Allay": "shot-turmeric", "ACV": "shot-acv", "Wheatgrass": "shot-wheatgrass"}
SLIDES = {   # variant: (title, items as (art, name, price, ingredients), end headline, end line)
    "bowls": ("Acai bowls", [("bowl-" + b["name"].lower(), b["name"], b["price"], B.ing_text(b["ing"])) for b in bowls],
              "Five acai bowls", "From $16, house-made granola on every one"),
    "toast": ("Avocado toast", [("toast-" + t["name"].lower(), t["name"], t["price"], B.ing_text(t["ing"])) for t in M["toasts"]["items"]],
              "Six avocado toasts", "On sourdough, from $10"),
    "greens": ("Greens + grains", [("greens-" + g["name"].lower(), g["name"], g["price"], B.ing_text(g["ing"])) for g in M["greens"]["items"]],
               "Greens + grains", "Mixed greens and quinoa, from $16"),
    "shots": ("Juice shots", [(SHOT_ART[s["name"]], s["name"], s["price"], B.ing_text(s["ing"])) for s in M["shots"]["items"]],
              "Four juice shots", "2oz, $6 each"),
}


def mini_spots(n):
    """Small cut-outs for the end card, spread over two loose rows under the address."""
    top = [(170 + i * (740 / max(1, (n + 1) // 2 - 1 or 1)), 210) for i in range((n + 1) // 2)]
    bot = [(290 + i * (500 / max(1, n // 2 - 1 or 1)), 430) for i in range(n // 2)]
    return (top + bot)[:n]


slides_html = ""
for key, (title, its, end_h, end_p) in SLIDES.items():
    body = "".join(f'''<div class="bslide b{k}"><img class="bowl" src="../art/{a}.webp" alt="">
  <h2 class="name">{E(n)}</h2><p class="price"><span class="num">{p}</span></p><p class="ing">{E(ing)}</p></div>''' for k, (a, n, p, ing) in enumerate(its))
    minis = "".join(f'<img class="mini" src="../art/{a}-s.webp" alt="" style="left:{x:.0f}px;top:{y:.0f}px">' for (a, *_), (x, y) in zip(its, mini_spots(len(its))))
    slides_html += f'''<div class="v-slides v-{key}">
    <h2 class="bw-title">{E(title)}</h2>{body}
    <div class="end"><h2 class="end-h">{E(end_h)}</h2><p class="end-p">{E(end_p)}</p><div class="minis">{minis}</div></div>
  </div>'''

BIZ = M["business"]
PAGE = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>LoLo promo</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Onest:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="promo.css">
<script>window.LOLO_PROMO = true; window.LAB = {json.dumps([{"n": j["name"], "c": j["color"], "g": j["glow"], "i": j["ing"]} for j in juices])};
window.SM = {json.dumps(SM)};</script>
<script type="importmap">{{"imports":{{"three":"../js/vendor/three.module.min.js"}}}}</script>
<script src="../js/vendor/gsap.min.js"></script>
</head><body>
<div class="stage">
  <div class="bg"></div>
  <canvas id="gl" width="1080" height="1920"></canvas>
  <div class="p-logo">{B.LOGO}</div>
  <div class="kicker"><span>Pressed this morning</span><span>on Main Street, Breckenridge</span></div>

  <div class="v-juice">{juice_html}
    <div class="end"><h2 class="end-h">Seven cold-pressed juices</h2><p class="end-p">{J["price"]} a bottle, pressed in-house every morning</p></div>
  </div>

  <div class="v-smoothie">{sm_html}
    <p class="price sm-price p16"><span class="size">16oz</span><span class="num">$10.50</span></p>
    <p class="price sm-price p24"><span class="size">24oz</span><span class="num">$12.50</span></p>
    <div class="end"><h2 class="end-h">Ten real fruit smoothies</h2><p class="end-p">16oz $10.50, 24oz $12.50</p></div>
  </div>

  {slides_html}

  <div class="foot"><p class="addr">{E(BIZ["street"].replace(". B4b", ""))}, Breckenridge</p><p class="hours">Open {E(BIZ["hours_text"])}</p></div>
  <div class="flood"></div>
</div>
<script type="module" src="promo.js"></script>
</body></html>
'''
(ROOT / "promo").mkdir(exist_ok=True)
(ROOT / "promo" / "index.html").write_text(PAGE, encoding="utf-8")
print("promo/index.html written")
