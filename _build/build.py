"""Build index.html for the LoLo Juice concept site (fresh theme, cut-out art) from menu.json.
Run: python _build/build.py   (art comes from _build/prep_art.py -> art/*.webp)"""
import html, json, math, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
M = json.loads((ROOT / "menu.json").read_text(encoding="utf-8"))
B = M["business"]
E = html.escape
VER = "33"


# ---------- helpers ----------
def art(name, alt, cls="", sizes="(max-width: 760px) 70vw, 30vw", eager=False, extra=""):
    """A transparent cut-out (WebP with alpha) from art/."""
    f = ROOT / "art" / f"{name}.webp"
    w, h = Image.open(f).size if f.exists() else (1000, 1000)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    c = f' class="{cls}"' if cls else ""
    return (f'<img{c} src="art/{name}-s.webp" srcset="art/{name}-s.webp 600w, art/{name}.webp {w}w" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{E(alt)}" {load} decoding="async"{extra}>')


def spiral(cx, cy, r, turns=3.0, steps=160):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        th = t * turns * 2 * math.pi
        pts.append(f"{cx + r * t * math.cos(th - math.pi / 2):.2f},{cy + r * t * math.sin(th - math.pi / 2):.2f}")
    return "M" + " L".join(pts)


def ell(x):
    return f"M{x},34 H{x+30} V40 H{x+22} V96 H{x+44} V86 H{x+50} V104 H{x} V98 H{x+8} V40 H{x} Z"


def leaves(cx, cy):
    t = cy - 30
    return (f'<path class="lg-stem" d="M{cx},{t+2} Q{cx+1},{t-6} {cx+3},{t-10}"/>'
            f'<path class="lg-leaf" d="M{cx},{t-3} C{cx-7},{t-14} {cx-20},{t-14} {cx-26},{t-8} C{cx-18},{t-3} {cx-8},{t-1} {cx},{t-3} Z"/>'
            f'<path class="lg-leaf" d="M{cx+3},{t-5} C{cx+6},{t-17} {cx+15},{t-23} {cx+25},{t-24} C{cx+23},{t-13} {cx+13},{t-6} {cx+3},{t-5} Z"/>')


def swirl(cx, cy, cls):
    return f'<g class="lg-swirl {cls}"><circle cx="{cx}" cy="{cy}" r="31" fill="none"/><path d="{spiral(cx, cy, 29)}"/></g>'


LOGO = (f'<svg class="logo" viewBox="0 0 240 136" role="img" aria-label="LoLo Juice">'
        f'<path class="lg-l" d="{ell(4)}"/>{leaves(90, 70)}{swirl(90, 70, "red")}'
        f'<path class="lg-l" d="{ell(124)}"/>{leaves(206, 70)}{swirl(206, 70, "orange")}'
        f'<text class="lg-juice" x="70" y="131">juice</text></svg>')

FAVICON = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 22 100 100">'
           f'<path d="{spiral(90, 76, 31)}" fill="none" stroke="#e2264d" stroke-width="8" stroke-linecap="round"/>'
           f'<path d="M90,40 C83,29 70,29 64,35 C72,40 82,42 90,40 Z" fill="#2fb463"/>'
           f'<path d="M93,38 C96,26 105,20 115,19 C113,30 103,37 93,38 Z" fill="#2fb463"/></svg>')

BODY = ("M80 62 H120 V80 C120 98 158 106 158 142 V418 C158 440 144 452 124 452 "
        "H76 C56 452 42 440 42 418 V142 C42 106 80 98 80 80 Z")


def citrus(cls, rim, flesh, seg, n=9):
    """Vector citrus slice for the loader (no image request needed)."""
    wedges = ""
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n + .06, 2 * math.pi * (k + 1) / n - .06
        p = [(50 + 6 * math.cos((a0 + a1) / 2), 50 + 6 * math.sin((a0 + a1) / 2)),
             (50 + 38 * math.cos(a0), 50 + 38 * math.sin(a0)), (50 + 38 * math.cos(a1), 50 + 38 * math.sin(a1))]
        wedges += f'<path d="M{p[0][0]:.1f},{p[0][1]:.1f} L{p[1][0]:.1f},{p[1][1]:.1f} A38,38 0 0 1 {p[2][0]:.1f},{p[2][1]:.1f} Z" fill="{seg}"/>'
    return (f'<svg class="{cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="{rim}"/>'
            f'<circle cx="50" cy="50" r="42" fill="{flesh}"/>{wedges}<circle cx="50" cy="50" r="4" fill="{flesh}"/></svg>')


LEAF = ('<svg class="{cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 96 C20 70 10 40 30 12 C45 26 80 30 86 8 '
        'C96 50 80 82 50 96 Z" fill="#2fb463"/><path d="M50 96 C52 60 60 36 80 14" stroke="#c8f169" stroke-width="3" fill="none"/></svg>')

LOADER = f'''<div class="loader" id="loader" aria-hidden="true">
  <div class="ld-stage">
    {citrus("ld-f ld-f1", "#f9c11b", "#fff6c7", "#ffd84d")}
    {citrus("ld-f ld-f2", "#f7931e", "#ffe0bd", "#ffa94d")}
    {citrus("ld-f ld-f3", "#e2264d", "#ffd0d8", "#ff6b86")}
    {LEAF.format(cls="ld-f ld-f4")}
    <svg class="ld-bottle" viewBox="0 0 200 464">
      <defs><clipPath id="ld-clip"><path d="{BODY}"/></clipPath>
        <clipPath id="ld-level"><rect class="ld-lvl" x="0" y="470" width="200" height="480"/></clipPath></defs>
      <path d="{BODY}" fill="#ffffff"/>
      <g clip-path="url(#ld-clip)">
        <g clip-path="url(#ld-level)">
          <rect x="0" y="0" width="200" height="150" fill="#ff6b86"/>
          <rect x="0" y="150" width="200" height="140" fill="#ffa94d"/>
          <rect x="0" y="290" width="200" height="190" fill="#7ccf4a"/>
        </g>
        <g class="ld-fill" transform="translate(0 470)"><path class="ld-wave" d="M-200 0 Q-150 -10 -100 0 T0 0 T100 0 T200 0 T300 0 T400 0 V8 H-200 Z" fill="#7ccf4a"/></g>
      </g>
      <path d="{BODY}" fill="none" stroke="#10372a" stroke-width="5"/>
      <rect x="72" y="10" width="56" height="48" rx="8" fill="#10372a"/>
    </svg>
    <p class="ld-num"><span>0</span>%</p>
    <p class="ld-word">Pressing your juice</p>
  </div>
  <div class="ld-flood"></div>
</div>'''


def bottle_svg(uid, name="Mean Green", color="#4f9a2c", level=.86):
    y = 452 - level * (452 - 112)
    return f'''<svg class="bottle" viewBox="0 0 200 464" aria-hidden="true"><defs><clipPath id="bc-{uid}"><path d="{BODY}"/></clipPath></defs>
  <path d="{BODY}" fill="rgba(255,255,255,.5)"/><g clip-path="url(#bc-{uid})"><rect class="b-liq" x="0" y="{y:.0f}" width="200" height="460" fill="{color}"/>
  <rect x="42" y="212" width="116" height="168" fill="#fbf6ec"/></g>
  <text x="108" y="250" text-anchor="middle" font-size="20" fill="#2a9d8f" class="b-name">{E(name)}</text>
  <path d="{BODY}" fill="none" stroke="rgba(16,55,42,.35)" stroke-width="2"/><rect x="74" y="12" width="52" height="46" rx="7" fill="#fff"/></svg>'''


def ing_text(s):
    return s.replace(" - ", ", ")


WAVE = ('<svg class="wave {cls}" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">'
        '<path d="M0,52 C180,92 360,8 620,40 C860,70 1080,96 1260,46 C1340,24 1400,30 1440,40 V90 H0 Z"/></svg>')


def wave(cls):
    return WAVE.format(cls=cls)


# ---------- data ----------
J = M["juices"]
FRUIT = {"cucumber": "f-cucumber", "celery": "f-celery", "spinach": "f-spinach", "kale": "f-kale", "lemon": "f-lemon",
         "ginger root": "f-ginger", "parsley": "f-parsley", "apple": "f-apple", "carrot": "f-carrot", "beet": "f-beet",
         "orange": "f-orange", "pineapple": "f-pineapple", "grapefruit": "f-grapefruit", "pear": "f-pear"}
# where ingredient cut-outs sit around the featured bottle (% of the stage), size and tilt
SPOTS = [(-40, -24, 1.0, -12), (30, -20, .8, 14), (-44, 10, .95, 10), (31, 18, .8, -10), (-36, 42, .85, -6), (27, 46, .72, 18)]

lab_rail = "".join(
    f'<li><button type="button" data-i="{i}" style="--c:{j["color"]}"><span class="dot"></span>{E(j["name"])}</button></li>'
    for i, j in enumerate(J["items"]))
lab_panels, lab_fruits = [], []
for i, j in enumerate(J["items"]):
    lab_panels.append(f'''<article class="lp" data-i="{i}" style="--c:{j["color"]}">
  <h3 class="lp-name">{E(j["name"])}</h3>
  <p class="lp-ing">{E(", ".join(j["ing"]))}</p>
  <p class="lp-price"><span class="lp-num">{J["price"]}</span><span class="lp-size">12oz bottle, pressed this morning</span></p>
</article>''')
    imgs = ""
    for k, ing in enumerate(j["ing"][:6]):
        x, y, s, r = SPOTS[k]
        imgs += art(FRUIT[ing], "", "lf-i", sizes="200px", extra=f' style="--x:{x}%;--y:{y}%;--s:{s};--r:{r}deg"')
    lab_fruits.append(f'<div class="lf" data-i="{i}">{imgs}</div>')
lab_json = json.dumps([{"n": j["name"], "c": j["color"], "g": j["glow"], "i": j["ing"]} for j in J["items"]])


def dish(art_id, name, ing, price, alt, tilt=0, extra="", cls="dish"):
    ing_html = f'<p class="d-ing">{E(ing)}</p>' if ing else ""
    return (f'<figure class="{cls}" style="--tilt:{tilt}deg"{extra}><div class="d-art">{art(art_id, alt, sizes="(max-width: 760px) 120px, 28vw")}</div>'
            f'<figcaption><p class="d-top"><span class="d-name">{E(name)}</span><span class="d-price">{price}</span></p>{ing_html}</figcaption></figure>')


TILTS = [-6, 4, -3, 7, -5, 3]
x = J["extras"]
straight = (dish("glass-celery", x[0]["name"], x[0]["size"], x[0]["price"], "A tall glass of fresh pressed celery juice", -4) +
            dish("glass-orange", x[1]["name"], x[1]["size"], x[1]["price"], "A tall glass of fresh squeezed orange juice", 5))
SHOT_ART = {"Wellness": "shot-wellness", "Turmeric Allay": "shot-turmeric", "ACV": "shot-acv", "Wheatgrass": "shot-wheatgrass"}
shots = "".join(dish(SHOT_ART[s["name"]], s["name"], ing_text(s["ing"]), s["price"], f'{s["name"]} juice shot', TILTS[k])
                for k, s in enumerate(M["shots"]["items"]))

SMOOTHIE_COLORS = {"LoLo": "#ec5f86", "Mountain Trop": "#7a6fd6", "Imperial": "#b9c94a", "Colorado": "#c2264f",
                   "Fast Break": "#9c86c9", "Cashew Coffee": "#b98a62", "Emerald": "#5f9e3a", "Elvis": "#e3cfa6",
                   "Acai Power": "#5a2350", "Apple Cinnamon": "#e2c28e"}


def smoothie(x):
    col = SMOOTHIE_COLORS.get(x["name"], "#ec5f86")
    if "price" in x:
        p, ing, extra = x["price"], ing_text(x["ing"]) + ". One size.", f' data-one="{x["price"]}"'
    else:
        p = f'<span class="sz" data-16="{x["p16"]}" data-24="{x["p24"]}">{x["p16"]}</span>'
        ing, extra = ing_text(x["ing"]), ""
    return (f'<li class="sm" data-color="{col}" style="--dc:{col}" tabindex="0"{extra}><p class="sm-top"><span class="sm-name">{E(x["name"])}</span>'
            f'<span class="sm-price">{p}</span></p><p class="sm-ing">{E(ing)}</p></li>')


smoothies = "".join(smoothie(x) for x in M["smoothies"]["items"])
boosters = " ".join(f'<p class="boost"><strong>{E(b["name"])} {b["price"]}</strong> {E(b["ing"])}</p>' for b in M["smoothies"]["boosters"])

bowl_slides = "".join(f'''<article class="bw" style="--k:{k}">
  <div class="bw-art">{art("bowl-" + b["name"].lower(), b["name"] + " acai bowl seen from above", sizes="(max-width: 760px) 300px, 42vw")}</div>
  <div class="bw-copy"><h3 class="bw-name">{E(b["name"])}</h3><p class="bw-price">{b["price"]}</p><p class="bw-ing">{E(ing_text(b["ing"]))}</p></div>
</article>''' for k, b in enumerate(M["bowls"]["items"]))

toasts = "".join(dish("toast-" + t["name"].lower(), t["name"], ing_text(t["ing"]), t["price"], f'{t["name"]} avocado toast', TILTS[k])
                 for k, t in enumerate(M["toasts"]["items"]))
greens = "".join(dish("greens-" + g["name"].lower(), g["name"], ing_text(g["ing"]), g["price"], f'{g["name"]} greens and grains bowl', TILTS[k])
                 for k, g in enumerate(M["greens"]["items"]))
OTHER_ART = {"Energy Balls": "other-energy", "Bonfire Burritos": "other-burrito", "AB Toast": "other-abtoast",
             "LoLo Granola Bowl": "other-granola", "Coffee": "other-coffee", "Two Leaves Tea": "other-tea"}


def other(k, o):
    if "prices" in o:
        price = " · ".join(f'{b}<small> {E(a)}</small>' for a, b in o["prices"])
    else:
        price = o["price"]
    return dish(OTHER_ART[o["name"]], o["name"], ing_text(o["ing"]), price, o["name"], TILTS[k])


others = "".join(other(k, o) for k, o in enumerate(M["other"]["items"]))

ADDR = f'{B["street"]}, {B["city"]}, {B["region"]} {B["zip"]}'
MAPQ = "LoLo+Juice,+505+S+Main+St,+Breckenridge,+CO+80424"
DIRECTIONS = f"https://www.google.com/maps/dir/?api=1&destination={MAPQ}"
TEL = "tel:+1" + B["phone"].replace("-", "")
MAIL_CUSTOM = (f'mailto:{B["email"]}?subject=Custom%20juice%20order&body=Hi%20LoLo%2C%20I%27d%20like%20a%20custom%20juice%3A%0A%0A'
               f'Ingredients%3A%0AHow%20many%3A%0APick-up%20day%3A%0AName%20and%20phone%3A')


def offers(items):
    out = []
    for x in items:
        p = x.get("price") or x.get("p16")
        if p:
            out.append({"@type": "MenuItem", "name": x["name"], "description": ing_text(x.get("ing", "")),
                        "offers": {"@type": "Offer", "price": p.strip("$"), "priceCurrency": "USD"}})
    return out


REV = M["reviews"]
SCHEMA = {
    "@context": "https://schema.org", "@type": "Restaurant", "name": B["name"],
    "servesCuisine": ["Juice bar", "Smoothies", "Acai bowls", "Healthy food"],
    "telephone": "+1-" + B["phone"], "email": B["email"], "priceRange": "$",
    "address": {"@type": "PostalAddress", "streetAddress": B["street"], "addressLocality": B["city"],
                "addressRegion": B["region"], "postalCode": B["zip"], "addressCountry": "US"},
    "openingHoursSpecification": [{"@type": "OpeningHoursSpecification",
                                   "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                                   "opens": B["open"], "closes": B["close"]}],
    "aggregateRating": {"@type": "AggregateRating", "ratingValue": REV["rating"], "reviewCount": REV["count"]},
    "sameAs": [f'https://www.instagram.com/{B["instagram"]}/'],
    "hasMenu": {"@type": "Menu", "hasMenuSection": [
        {"@type": "MenuSection", "name": "Cold pressed juice", "hasMenuItem": [
            {"@type": "MenuItem", "name": j["name"], "description": ", ".join(j["ing"]),
             "offers": {"@type": "Offer", "price": J["price"].strip("$"), "priceCurrency": "USD"}} for j in J["items"]]},
        {"@type": "MenuSection", "name": "Juice shots", "hasMenuItem": offers(M["shots"]["items"])},
        {"@type": "MenuSection", "name": "Real fruit smoothies", "hasMenuItem": offers(M["smoothies"]["items"])},
        {"@type": "MenuSection", "name": "Acai bowls", "hasMenuItem": offers(M["bowls"]["items"])},
        {"@type": "MenuSection", "name": "Avocado toasts", "hasMenuItem": offers(M["toasts"]["items"])},
        {"@type": "MenuSection", "name": "Greens + grains", "hasMenuItem": offers(M["greens"]["items"])},
    ]},
}


def stars(r):
    full, part, out = int(r), r - int(r), ""
    for k in range(5):
        out += f'<i style="--f:{100 if k < full else (round(part * 100) if k == full else 0)}%"></i>'
    return out


reviews = "".join(f'''<figure class="rv"><blockquote><p>{E(r["quote"])}</p></blockquote>
  <figcaption><span class="rv-who">{E(r["name"])}</span>, Google review, about the <a href="#{r["section"]}">{E(r["mentions"].lower())}</a></figcaption></figure>'''
                  for r in REV["items"])

REELS = [("promo-juice", "Cold-pressed juice"), ("promo-smoothie", "Real fruit smoothies"), ("promo-bowls", "Acai bowls"),
         ("promo-toast", "Avocado toast"), ("promo-greens", "Greens + grains"), ("promo-shots", "Juice shots")]
reels = "".join(
    f'<figure class="reel" style="--tilt:{t}deg"><video src="videos/{k}.mp4" poster="videos/{k}.jpg" muted playsinline loop preload="none" '
    f'aria-label="{E(label)}"></video><button class="pbtn" type="button" aria-label="Play {E(label)} with sound"><span></span></button>'
    f'<figcaption>{E(label)}</figcaption></figure>'
    for (k, label), t in zip(REELS, (-3, 2, -2, 2, -3, 3)))

CATS = [("juice", "Juice"), ("shots", "Shots"), ("smoothies", "Smoothies"), ("bowls", "Acai bowls"),
        ("toasts", "Avocado toast"), ("greens", "Greens + grains"), ("other", "Other things")]
cats = "".join(f'<li><a href="#{a}" data-cat="{a}">{b}</a></li>' for a, b in CATS)

# hero: Mean Green's ingredients floating around the bottle (depth = parallax strength)
HERO_FRUIT = [("f-cucumber", -36, -30, 1.0, -18, 1.4), ("f-lemon", 38, -34, .95, 12, 1.1), ("f-kale", -44, 22, 1.25, 8, .7),
              ("f-ginger", 40, 26, .9, -10, 1.3), ("f-celery", 26, -6, .8, 24, .5), ("f-spinach", -22, 44, .8, -26, .9),
              ("f-strawberry", 8, -46, .6, 10, .4), ("f-mint", -8, 40, .55, 30, 1.6)]
hero_fruit = "".join(art(n, "", "hf", sizes="220px", eager=k < 4,
                         extra=f' style="--x:{x}%;--y:{y}%;--s:{s};--r:{r}deg" data-depth="{d}"')
                     for k, (n, x, y, s, r, d) in enumerate(HERO_FRUIT))
custom_fruit = "".join(art(n, "", "cf", sizes="200px", extra=f' style="--x:{x}%;--y:{y}%;--s:{s};--r:{r}deg"')
                       for n, x, y, s, r in [("f-carrot", -40, -24, .6, -20), ("f-beet", 42, -18, .9, 14), ("f-orange", -34, 32, .85, 8),
                                             ("f-apple", 38, 34, .9, -12), ("f-ginger", 4, -44, .7, 30)])

PAGE = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>LoLo Juice | Cold-pressed juice, smoothies and acai bowls in Breckenridge</title>
<meta name="description" content="Cold-pressed juice pressed in-house daily, real fruit smoothies, acai bowls, avocado toast and salads on Main Street, Breckenridge. Open {E(B["hours_text"])}.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f5fbf2">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Onest:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css?v={VER}">
<script>document.documentElement.classList.add('js');if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('rm')</script>
<script type="application/ld+json">{json.dumps(SCHEMA, separators=(",", ":"))}</script>
</head>
<body>
{LOADER}
<a class="skip" href="#juice">Skip to the menu</a>

<header class="nav">
  <a class="nav-logo" href="#top" aria-label="LoLo Juice, back to top">{LOGO}</a>
  <nav class="nav-links" aria-label="Main">
    <a href="#juice">Menu</a><a href="#custom">Custom juice</a><a href="#reviews">Reviews</a><a href="#visit">Visit</a>
  </nav>
  <p class="status" data-open="{B["open"]}" data-close="{B["close"]}"><span class="status-dot"></span><span class="status-text">{E(B["hours_text"])}</span></p>
  <a class="btn btn-solid btn-sm nav-call" href="{TEL}">Call {B["phone"]}</a>
</header>

<main>
<section class="hero" id="top" aria-label="Welcome">
  <div class="blobs" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
  <div class="hero-copy">
    <p class="hero-place">Juice bar on Main Street, Breckenridge</p>
    <h1 class="hero-title"><span class="ln"><span>Foods</span></span><span class="ln"><span>that</span></span><span class="ln"><span>inspire.</span></span></h1>
    <p class="hero-sub">Cold-pressed juice, real fruit smoothies, acai bowls and avocado toast. Fresh, healthy and delicious, pressed in-house every morning.</p>
    <div class="cta"><a class="btn btn-solid" href="#juice">See the menu</a><a class="btn btn-ghost" href="{DIRECTIONS}" target="_blank" rel="noopener">Get directions</a></div>
  </div>
  <div class="hero-stage" aria-hidden="true">
    <canvas class="hero-canvas"></canvas>
    <div class="hero-fallback">{bottle_svg("hero")}</div>
    {hero_fruit}
    <div class="hero-spread" aria-hidden="true">
      {art("bowl-beyond", "", "hs hs-bowl", sizes="90vw", eager=True)}
      {art("toast-summit", "", "hs hs-toast", sizes="40vw", eager=True)}
      {art("glass-orange", "", "hs hs-glass", sizes="40vw", eager=True)}
      {art("f-strawberry", "", "hs hs-f1", sizes="80px", eager=True)}
      {art("f-lemon", "", "hs hs-f2", sizes="80px", eager=True)}
      {art("f-mint", "", "hs hs-f3", sizes="80px", eager=True)}
      {art("f-blueberry", "", "hs hs-f4", sizes="80px", eager=True)}
    </div>
  </div>
  {wave("w-hero")}
</section>

<section class="lab" id="juice" aria-labelledby="lab-h">
  <div class="lab-pin">
    <div class="lab-bg" aria-hidden="true"></div>
    <header class="lab-head">
      <h2 id="lab-h">Cold-pressed juice</h2>
      <p>{E(J["note"])}. Every bottle {J["price"]}.</p>
    </header>
    <p class="lab-hint" aria-live="polite"><span class="lh-count">1 of {len(J["items"])}</span><span class="lh-text">Scroll down for the next drink</span><span class="lh-arrow" aria-hidden="true"></span></p>
    <ol class="lab-rail" aria-label="Choose a juice">{lab_rail}</ol>
    <canvas class="lab-canvas" aria-hidden="true"></canvas>
    <div class="lab-bottle" aria-hidden="true">{bottle_svg("lab")}</div>
    <div class="lab-fruits" aria-hidden="true">{"".join(lab_fruits)}</div>
    <div class="lab-panels">{"".join(lab_panels)}</div>
    <div class="lab-meter" aria-hidden="true"><span></span></div>
  </div>
</section>

<div class="menu">
  {wave("w-menu")}
  <nav class="cats" aria-label="Menu sections"><ul>{cats}</ul></nav>

  <section class="sec" id="extras" aria-labelledby="ex-h">
    <header class="sec-head"><h2 class="h2" id="ex-h">Straight up</h2><p class="note">Single-ingredient, pressed or squeezed to order.</p></header>
    <div class="row row-2">{straight}</div>
  </section>

  <section class="sec" id="shots" aria-labelledby="sh-h">
    <header class="sec-head"><h2 class="h2" id="sh-h">Juice shots</h2><p class="note">{E(M["shots"]["note"])}. One quick hit of ginger, turmeric, vinegar or wheatgrass.</p></header>
    <div class="row row-4">{shots}</div>
  </section>

  <section class="sec smoothies" id="smoothies" aria-labelledby="sm-h">
    <div class="cup-stage">
      <canvas class="cup-canvas" aria-hidden="true"></canvas>
      <div class="holo" aria-live="polite"><p class="holo-name">LoLo</p><p class="holo-meta"><span class="holo-size">16oz</span> real fruit smoothie</p><p class="holo-price">$10.50</p></div>
      <p class="cup-hint" aria-hidden="true">Pick a smoothie to pour it. Drag to turn the cup.</p>
    </div>
    <div class="sm-body">
      <h2 class="h2" id="sm-h">Real fruit smoothies</h2>
      <div class="size" role="radiogroup" aria-label="Smoothie size">
        <button type="button" role="radio" aria-checked="true" data-size="16">16oz</button>
        <button type="button" role="radio" aria-checked="false" data-size="24">24oz</button><span class="size-thumb" aria-hidden="true"></span>
      </div>
      <ul class="sm-list">{smoothies}</ul>
      <div class="boosters"><h3 class="h3">Smoothie boosters</h3>{boosters}</div>
    </div>
  </section>

  <section class="bowls" id="bowls" aria-labelledby="bw-h">
    <div class="bowls-pin">
      <header class="bw-head"><h2 class="h2" id="bw-h">Acai bowls</h2><p class="note">{E(M["bowls"]["note"])}.</p></header>
      <div class="bw-track">{bowl_slides}</div>
    </div>
  </section>

  <section class="sec" id="toasts" aria-labelledby="ts-h">
    <header class="sec-head"><h2 class="h2" id="ts-h">Avocado toasts</h2><p class="note">{E(M["toasts"]["note"])}.</p></header>
    <div class="row row-3">{toasts}</div>
  </section>

  <section class="sec" id="greens" aria-labelledby="gr-h">
    <header class="sec-head"><h2 class="h2" id="gr-h">Greens + grains</h2><p class="note">{E(M["greens"]["note"])}.</p></header>
    <div class="row row-3 row-greens">{greens}</div>
  </section>

  <section class="sec" id="other" aria-labelledby="ot-h">
    <header class="sec-head"><h2 class="h2" id="ot-h">Other things</h2><p class="note">Coffee, tea, burritos and the energy balls people buy by the dozen.</p></header>
    <div class="row row-3 row-small">{others}</div>
  </section>
</div>

<section class="custom" id="custom" aria-labelledby="cu-h">
  {wave("w-custom")}
  <div class="custom-stage" aria-hidden="true"><canvas class="custom-canvas"></canvas>{custom_fruit}</div>
  <div class="custom-copy">
    <h2 class="h2" id="cu-h">Your blend, your ingredients.</h2>
    <p>Tell us what you want pressed. Order today and pick it up tomorrow on Main Street.</p>
    <div class="cta"><a class="btn btn-dark" href="{TEL}">Call to order</a><a class="btn btn-ghost-dark" href="{MAIL_CUSTOM}">Email your order</a></div>
  </div>
</section>

<section class="reels" id="reels" aria-labelledby="re-h">
  {wave("w-reels")}
  <header class="sec-head"><h2 class="h2" id="re-h">Fifteen seconds of fresh</h2><p class="note">Short promo reels made from this menu, ready for Instagram, TikTok and YouTube Shorts.</p></header>
  <div class="reel-row">{reels}</div>
</section>

<section class="reviews" id="reviews" aria-labelledby="rv-h">
  {wave("w-reviews")}
  <div class="rv-head">
    <h2 class="h2" id="rv-h">What guests say on Google</h2>
    <p class="rv-score"><span class="rv-num">{REV["rating"]}</span><span class="rv-stars" aria-hidden="true">{stars(REV["rating"])}</span>
      <span class="rv-of">out of 5 from {REV["count"]} Google reviews</span></p>
    <a class="btn btn-line" href="{REV["maps_url"]}" target="_blank" rel="noopener">Read all reviews on Google</a>
  </div>
  <div class="rv-list">{reviews}</div>
</section>

<section class="visit" id="visit" aria-labelledby="vi-h">
  {wave("w-visit")}
  <div class="visit-copy">
    <h2 class="h2" id="vi-h">Come say hi</h2>
    <p class="visit-years">{B["years"]} years on Main Street, Breckenridge.</p>
    <dl class="facts">
      <div><dt>Address</dt><dd>{E(B["street"])}<br>{B["city"]}, {B["region"]} {B["zip"]}</dd></div>
      <div><dt>Hours</dt><dd>{E(B["hours_text"])}</dd></div>
      <div><dt>Phone</dt><dd><a href="{TEL}">{B["phone"]}</a></dd></div>
      <div><dt>Email</dt><dd><a href="mailto:{B["email"]}">{B["email"]}</a></dd></div>
    </dl>
    <div class="cta"><a class="btn btn-solid" href="{DIRECTIONS}" target="_blank" rel="noopener">Get directions</a>
      <a class="btn btn-line" href="https://www.instagram.com/{B["instagram"]}/" target="_blank" rel="noopener">@{B["instagram"]}</a></div>
  </div>
  <div class="visit-map"><iframe title="Map to LoLo Juice, {E(ADDR)}" src="https://www.google.com/maps?q={MAPQ}&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
</section>
</main>

<footer class="foot">
  {wave("w-foot")}
  <div class="foot-in">
    <div class="foot-logo">{LOGO}</div>
    <p>{E(ADDR)}<br>{E(B["hours_text"])}</p>
    <p><a href="{TEL}">{B["phone"]}</a><br><a href="https://www.instagram.com/{B["instagram"]}/" target="_blank" rel="noopener">Instagram</a></p>
    <p class="credit">Concept site by <a href="https://summititservices.org/?from=lolo-concept" target="_blank" rel="noopener">Summit IT Services</a>. Menu and prices from LoLo Juice; food images are illustrations made for this concept.</p>
  </div>
</footer>

<nav class="dock" aria-label="Quick actions"><a href="{TEL}">Call</a><a href="#juice">Menu</a><a href="{DIRECTIONS}" target="_blank" rel="noopener">Directions</a></nav>

<script>window.LAB={lab_json};window.LABPRICE="{J["price"]}"</script>
<script type="importmap">{{"imports":{{"three":"./js/vendor/three.module.min.js"}}}}</script>
<script type="module" src="js/bottles3d.js?v={VER}"></script>
<script src="js/vendor/gsap.min.js" defer></script>
<script src="js/vendor/ScrollTrigger.min.js" defer></script>
<script src="js/vendor/lenis.min.js" defer></script>
<script src="js/site.js?v={VER}" defer></script>
</body>
</html>
'''

(ROOT / "index.html").write_text(PAGE, encoding="utf-8")
(ROOT / "favicon.svg").write_text(FAVICON, encoding="utf-8")
print("index.html", len(PAGE) // 1024, "KB")
