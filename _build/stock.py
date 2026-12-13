"""Find openly licensed stock photos through the Openverse API (no key; commercial use + modification allowed).
  python _build/stock.py search      -> _stock/<slot>.json + _stock/<slot>_sheet.jpg (numbered thumbnails to choose from)
  python _build/stock.py get         -> downloads the picks in _build/stock_picks.json to src_stock/<slot>.<ext> + CREDITS.json
Prefers CC0 / public domain; CC BY images need the credit line that get writes into CREDITS.json."""
import io, json, pathlib, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_stock"; OUT.mkdir(exist_ok=True)
UA = {"User-Agent": "SummitITServices-ConceptBuilder/1.0 (+https://summititservices.org)"}

SLOTS = {
    "hero": "fresh juice bottles colorful",
    "juice-glasses": "fresh juice glasses colorful",
    "green-juice": "green juice glass",
    "orange-juice": "orange juice glass",
    "celery-juice": "celery juice",
    "ginger-shot": "ginger shot",
    "wheatgrass": "wheatgrass shot",
    "smoothie": "smoothie glass fruit",
    "smoothie-pink": "strawberry smoothie",
    "acai": "acai bowl",
    "smoothie-bowl": "smoothie bowl top view",
    "avocado-toast": "avocado toast",
    "quinoa-salad": "quinoa salad bowl",
    "salad-bowl": "healthy salad bowl avocado",
    "energy-balls": "energy balls",
    "burrito": "breakfast burrito",
    "coffee": "coffee cup top view",
    "produce": "fresh vegetables fruit flat lay",
    "lemons": "lemons",
    "citrus-slices": "citrus slices",
    "berries": "fresh berries",
    "ginger-turmeric": "ginger turmeric root",
    "beets-carrots": "beets carrots",
    "leafy-greens": "kale spinach",
}


def get(url, tries=3):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:  # rate limit or a slow host: back off and retry
            if k == tries - 1:
                raise
            time.sleep(4 * (k + 1))


def search(slot, q):
    url = ("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
        {"q": q, "license_type": "commercial,modification", "size": "large", "page_size": 20, "mature": "false"}))
    res = json.loads(get(url))["results"]
    keep = [r for r in res if r["license"] in ("cc0", "pdm", "by") and (r.get("width") or 0) >= 1800]
    keep.sort(key=lambda r: (r["license"] == "by", -(r.get("width") or 0)))
    keep = keep[:16]
    (OUT / f"{slot}.json").write_text(json.dumps(keep, indent=1), encoding="utf-8")
    W = 300; cols = 4; rows = (len(keep) + cols - 1) // cols or 1
    sheet = Image.new("RGB", (cols * W, rows * (W + 22)), "white"); d = ImageDraw.Draw(sheet)
    for i, r in enumerate(keep):
        try:
            im = Image.open(io.BytesIO(get(r["thumbnail"]))).convert("RGB"); im.thumbnail((W, W))
            x, y = (i % cols) * W, (i // cols) * (W + 22)
            sheet.paste(im, (x, y))
            d.text((x + 4, y + W + 4), f'{i} {r["license"]} {r["source"]} {r["width"]}x{r["height"]}', fill="black")
        except Exception as e:
            print("thumb fail", slot, i, e)
    sheet.save(OUT / f"{slot}_sheet.jpg", quality=82)
    print(slot, len(keep), flush=True)


def fetch_picks():
    picks = json.loads((ROOT / "_build" / "stock_picks.json").read_text(encoding="utf-8"))
    dest = ROOT / "src_stock"; dest.mkdir(exist_ok=True)
    credits = {}
    for name, (slot, idx) in picks.items():
        r = json.loads((OUT / f"{slot}.json").read_text(encoding="utf-8"))[idx]
        data = get(r["url"])
        im = Image.open(io.BytesIO(data)); im.load()
        f = dest / f"{name}.jpg"
        im.convert("RGB").save(f, quality=94)
        credits[name] = {"title": r["title"], "creator": r.get("creator"), "license": r["license"], "license_url": r.get("license_url"),
                         "source": r["source"], "page": r.get("foreign_landing_url"), "attribution": r.get("attribution")}
        print(name, im.size, r["license"], flush=True)
    (dest / "CREDITS.json").write_text(json.dumps(credits, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    if sys.argv[1] == "search":
        only = sys.argv[2:] or list(SLOTS)
        for s in only:
            search(s, SLOTS[s]); time.sleep(1.2)
    else:
        fetch_picks()
