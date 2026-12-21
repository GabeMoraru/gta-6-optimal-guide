"""Street views and exact pins for the route steps in PLAN (below).

Makes, for every PLAN step: a positions.json entry (pos = where it starts, spots = other exact places, link) and a
streetviews.json entry (8:5 crops of the game's own map with pin/spot marks, street names, place labels), plus the crops
as public/maps/<key>.webp. Same pipeline as the Mac guide's crops one level up (`--verify` checks that):
  imagery  GTAVIMap tiles (the game's map, tiled by Jean Ropke) from vice-city.app's PMTiles mirror. (c) Rockstar Games
  streets  gtadb.org (CC BY 4.0) via vice-city.app/assets/leonida-streets.json; place labels: vice-city.app pins
  render   800x500 CSS px at 1 m/px (wider to fit several spots, up to 1.6 m/px), drawn at 1.5x = 1200x750 by headless
           Chromium, encoded by `cwebp -q 72 -m 6`
  name     public/maps/<sha1("round(cx)|round(cy)|mpp with 2 decimals")[:10]>.webp, cx/cy = crop centre in world units
Coordinates: world = GTA Boss marker units (x east, y north); vice-city.app pins map to it by VCA_TO_WORLD; gtadb
landmarks are vice-city.app units x10; world -> poster by world_to_poster() (route.json calibration frame).

Add a step: put `"<step id>": (start, [(spot, label), ...], start label, link or None)` in PLAN, where start and spot are
'vca:<pin id>' (vice-city.app/assets/leonida-map.json), 'boss:<GTA Boss map slug>' or 'gtadb:<landmark id>'
(map.gtadb.org/data/6/landmarks.json); start may be None (spots only). Then:
  python3 scripts/streetviews.py --plan     # print the entries, change nothing
  python3 scripts/streetviews.py            # render missing crops, upsert PLAN's entries into the two JSON files
  python3 scripts/streetviews.py --verify   # JSON and crops match a fresh run; a Mac-guide crop re-renders byte-for-byte
Needs: Python 3.10+ (standard library only), cwebp (brew install webp), and headless Chromium: Google Chrome, or
Playwright's chrome-headless-shell (npm run test:install; ~/Library/Caches/ms-playwright or /opt/pw-browsers), or set
STREETVIEWS_CHROME. Downloads are cached in node_modules/.cache/streetviews/ (delete it to refresh the pin data).
"""
import glob, gzip, hashlib, json, math, os, pathlib, struct, subprocess, sys, time, urllib.request

APP = pathlib.Path(__file__).resolve().parent.parent
DATA, MAPS = APP / "src/model/data", APP / "public/maps"
CACHE = APP / "node_modules/.cache/streetviews"
CSS_W, CSS_H, DEVICE_SCALE, DEFAULT_MPP, FIT_MAX_MPP, WEBP_QUALITY = 800, 500, 1.5, 1.0, 1.6, 72
TILES_URL = "https://vc-tiles.gss-lang.dev/gtavimap/day.pmtiles"
USER_AGENT = "Mozilla/5.0 (Leonida Route street views)"
# vice-city.app pin units -> world, affine fitted on 178 places named the same on GTA Boss (median residual 5.5 units)
VCA_TO_WORLD = [[9.995620262266055, -0.029345027977168085], [-0.013318419977471529, 10.026543626751163], [0.2808110975185412, -0.9436082888534134]]

def vca_to_world(x, y):
    (a, b), (c, d), (e, f) = VCA_TO_WORLD
    return (x * a + y * c + e, x * b + y * d + f)

def world_to_poster(x, y):
    """World -> poster px (0.1825/unit; markers sit 350 units south of the imagery) -> route.json's normalised frame."""
    scale, frame = 0.1825, 0.953 * 3840
    left, top = 2805 / 2 - frame / 2, 0.022 * 3840
    return [round((scale * x + 2061.6 - left) / frame, 4), round((-scale * y + 2131.2 - scale * 350 - top) / frame, 4)]
assert world_to_poster(-684.3, 1200.1) == [0.646, 0.482]  # wtvc's Jack of Hearts in positions.json

# ── downloads (cached) ──
def http_get(url, headers=None, byte_range=None):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, **(headers or {})})
    if byte_range: request.add_header("Range", f"bytes={byte_range[0]}-{byte_range[0] + byte_range[1] - 1}")
    with urllib.request.urlopen(request, timeout=60) as response: body = response.read()
    time.sleep(0.15)  # polite to the free hosts
    return body

def cached_json(name, url, headers=None):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(http_get(url, headers))
    return json.loads(path.read_text())

def devalue_unflatten(array):
    """SvelteKit's __data.json encoding: values reference each other by index."""
    memo = {}
    def hydrate(index):
        if index == -1: return None
        if index in memo: return memo[index]
        value = array[index]
        if isinstance(value, list) and not (value and isinstance(value[0], str) and value[0] in ("Date", "Set", "Map", "BigInt", "RegExp")):
            value = [hydrate(each) for each in value]
        elif isinstance(value, dict): value = {key: hydrate(each) for key, each in value.items()}
        memo[index] = value
        return value
    return hydrate(0)

VCA_PINS = {pin["id"]: pin for pin in cached_json("vca-pins.json", "https://vice-city.app/assets/leonida-map.json")["pins"]}
STREETS = cached_json("vca-streets.json", "https://vice-city.app/assets/leonida-streets.json")["s"]
_gtadb = None
def gtadb_landmark(landmark_id):
    global _gtadb
    _gtadb = _gtadb or cached_json("gtadb-landmarks.json", "https://map.gtadb.org/data/6/landmarks.json", {"Referer": "https://map.gtadb.org/"})
    return _gtadb[landmark_id]

def boss_marker(slug):
    raw = cached_json(f"boss/{slug}.json", f"https://www.gtaboss.gg/gta-6/map/{slug}/__data.json")
    node = next(n for n in raw["nodes"] if n and n.get("type") == "data" and isinstance(n["data"][0], dict) and "marker" in n["data"][0])
    return devalue_unflatten(node["data"])["marker"]

def resolve(reference):
    """'vca:<id>' | 'gtadb:<id>' | 'boss:<slug>' -> (world xy, the source's own name, page link or None)."""
    kind, key = reference.split(":", 1)
    if kind == "vca":
        pin = VCA_PINS[key]; page = pin.get("pg")
        return vca_to_world(pin["x"], pin["y"]), pin["n"], page and f"https://vice-city.app/map/places/{page}"
    if kind == "gtadb":
        landmark = gtadb_landmark(key)
        return vca_to_world(landmark[1][0] / 10, landmark[1][1] / 10), landmark[0].split(",")[0], None
    if kind == "boss":
        marker = boss_marker(key)
        return tuple(marker["at"]), marker["title"], "https://www.gtaboss.gg/gta-6/map/" + key
    raise SystemExit(f"streetviews.py: unknown reference {reference!r}")

# ── PLAN: step id -> (start, [(spot, label)], start label, link override (shows every spot of a kind)) ──
JASON, RUSTY, STARLET, DELIGHTS = "vca:pl266", "vca:pl325", "boss:safehouses-starlet-motel", "vca:g1089608"
RAUL, DUNK, KENTON = "gtadb:L4656", "boss:fences-dunk", "vca:g1090289"
CAL, MOSES = ("vca:pl848", "Cal's house"), ("vca:g1090285", "Moses' garage")
PLAN = {
    "prologue": ("vca:blandmark006", [], "Hamlet Correctional Facility", None),
    "ch1-gear-up": ("vca:g1090009", [], "Chuck's Tackle & Shot (Ammu-Nation)", None),
    "lab-fees": (None, [("vca:pl4395", "Brian's lockup")], None, None),
    "just-a-scratch": ("vca:pl3492", [], "Coastal Auto Care (Joey)", None),
    "pipework": ("vca:pl1018", [], "Mandy's house", None),
    "hey-arnold": ("vca:g1091530", [], "Crastenburg Hotel poolside bar", None),
    "island-dreams": (KENTON, [], "Kenton's beach shop", None),
    "feng-shui": (JASON, [], "Jason's house", None),
    "homecoming-errands": (None, [("vca:g1090176", "The Siren's Chest")], None, None),
    "coming-home": ("vca:blandmark006", [(RUSTY, "The Rusty Anchor")], "Hamlet Correctional Facility", None),
    "buck-me": ("vca:pl3267", [], "Fleeca, Key Lento", None),
    "balcony-meditation": (JASON, [], "Jason's house", None),
    "day-release": (RUSTY, [], "The Rusty Anchor", None),
    "ring-the-bell": (RUSTY, [CAL], "The Rusty Anchor", None),
    "clock-out": ("vca:pl761", [], "Key Lento Community Center", None),
    "clear-skies": ("vca:bpublictransport034", [("vca:bpublictransport016", "Southpoint Airfield (swamp airstrip)")], "Sherwin Boatworks seaplane, Southwind", None),
    "building-a-life": (JASON, [], "Jason's house", None),
    "shirley": ("vca:pl3044", [("vca:g1090282", "Three Sheets Liquor"), ("vca:pl505", "Peggy's house")], "Shirley's house", None),
    "exotic-parrot": ("vca:bsafe061", [], "Stash behind Three Sheets Liquor", None),
    "lookout-tower": ("vca:g1091637", [], "Badger R&D tower (rifle + parachute)", None),
    "spy-boat": ("vca:owaink-curiosity-036", [], "Spy-boat wreck", None),
    "kirk-1": ("vca:beasteregg162", [("vca:vskeeters", "Kirk's flyer (Skeeter's)")], "Kirk's flyer (Rusty Anchor)", None),
    "kenton-early": (KENTON, [("vca:g1098975", "Ética Laxa wreck"), ("vca:g1098976", "de la Noche wreck"), ("vca:g1098978", "Lujuriosa wreck")], "Kenton's beach shop", None),
    "kingfisher-ops-ch1": (None, [("boss:illegal-operations-fishing-shacks", "Fishing Shacks"), ("boss:illegal-operations-manatee-motel", "Manatee Motel"),
                                  ("boss:illegal-operations-sunrise-rv-park", "Sunrise RV Park")], None, "https://www.gtaboss.gg/gta-6/map?category=illegal-operations"),
    "jason-house-reads": (JASON, [], "Jason's house", None),
    "swamped": ("vca:pl326", [], "Brian's Marina", None),
    "don-gone": ("vca:g1090295", [], "Donnie's trailer", None),
    "donnies-lost-drugs": (None, [("vca:bhiddenpackage114", "Donnie's sunken boat"), ("vca:pl4395", "Brian's lockup")], None, None),
    "recalibration": (JASON, [CAL], "Jason's house", None),
    "tourist-trap": ("vca:pl625", [CAL], "Grassrivers Visitor Center", None),
    "home-sweet-home": (JASON, [], "Jason's house", None),
    "discharge-time": ("vca:bhospital00Y", [], "Vice City Hospital, Rockridge", None),
    "whats-in-the-bag": (STARLET, [], "Starlet Motel", None),
    "overnight-charges": (STARLET, [], "Starlet Motel reception", None),
    "ambulance-chaser": (STARLET, [], "Starlet Motel", None),
    "just-moved-in": ("vca:g1090182", [], "Alpha convenience store", None),
    "play-nurse": (STARLET, [], "Starlet Motel", None),
    "girls-trip": (DELIGHTS, [("vca:pl316", "Car wash"), (DUNK, "Dunk's trailer")], "Delights Cabaret", None),
    "lucia-errands-ch2": (None, [("vca:g1091299", "Pearl House salon"), ("vca:g1091265", "Bargain World"), ("vca:pl2413", "Gellhorn Outfitters")], None, None),
    "moses-intro": ("vca:hplacegellhornwatkins", [], "Watkins Auto Parts", None),
    "daily-driver": ("vca:pl968", [MOSES], "Old Traders Union building", None),
    "kyle-farm": (STARLET, [("boss:illegal-operations-farm-fix-meth-lab", "McKittrick Farm")], "'Pilot Wanted' flyer, Starlet Motel", None),
    "alvan-start": ("vca:bsidemission032", [("vca:brandomevent722", "Abandoned warehouse (across from Moses)")], "Missing-person posters, Starlet reception", None),
    "behind-on-payments": (STARLET, [], "Starlet Motel reception", None),
    "slam-dunk": (DUNK, [], "Dunk's trailer", None),
    "breakfast-run": ("vca:pl310", [], "Hank's Waffles", None),
    "coffee-break": (STARLET, [], "Starlet Motel", None),
    "impounded-vehicle": ("vca:bpolicestation014", [], "Port Gellhorn impound lot", None),
    "avery-pawn": ("vca:g1090175", [], "Avery Pawn", None),
    "kingpin-ch2": ("boss:illegal-operations-kingpin-bowling", [("boss:illegal-operations-brooks-boatworks", "Brooks Boatworks (Kolt loop)")], "Kingpin Bowling", None),
    "billy-ch2": ("vca:pl512", [], "Thrillbilly Mud Club", None),
    "bret-intro": ("boss:fences-killtelligence-provisions", [], "Killtelligence Provisions (Bret)", None),
    "wyman-dominator": (STARLET, [], "Starlet Motel parking lot", None),
    "motel-sweep": (STARLET, [], "Starlet Motel", None),
    "afternoon-delight": (DELIGHTS, [], "Delights Cabaret", None),
    "checking-out": (STARLET, [], "Starlet Motel", None),
    "car-service": ("boss:illegal-operations-slator-towing-inc", [("boss:fences-randy", "Leonida Auto World (Randy)")], "Slator Towing (chop shop)", None),
    "slre": ("vca:pl5101", [("gtadb:L365", "Hamlet Homewares")], "Mia's office (Caminos Associates)", None),
    "hidden-charges": (RAUL, [], "Raul's planning room", None),
    "pre-heist": (RAUL, [], "Raul's planning room", None),
    "photo-shoot": ("vca:pl245", [], "The Borough Condominiums (roof)", None),
    "eddie": ("gtadb:L150", [], "Heathcliff Heights", None),
    "watch-it": ("vca:pl5238", [], "Caliber Watches & Jewelry", None),
    "power-play": ("gtadb:L1707", [], "Vice-Dale Water & Sewer (Kordell)", None),
    "vcia-takedown": (RAUL, [("boss:airports-vice-city-international-airport", "VCIA")], "Raul's planning room", None),
    "vaults": ("vca:pl1141", [], "Café Orquídea", None),
    "randy-late": ("vca:bvehiclerequest022", [], "Dalton Island Club (SPA SPLENDIDO arch)", None),
}
# A Mac-guide entry (made by the original generator) that --verify re-derives to prove the pipeline is unchanged.
LEGACY_CHECK = ("wtvc", "boss:nightclubs-jack-of-hearts", [("boss:safehouses-bayside-apartments-201", "Bayside Apartments 201")], "Jack of Hearts")

# ── overlays ──
LABEL_KINDS = {"place", "landmark", "gov", "leisure", "hotel", "store", "bar", "nightclub", "hospital", "police", "fire", "metro", "transport", "bank", "bigbank",
               "guns", "gym", "supermarket", "liquor", "pawn", "jewel", "jewelhi", "modshop", "spray", "airport", "golf", "marina", "safehouse", "dealer", "payday", "cafe", "food"}
GENERIC_NAMES = {"Bridge", "Mural", "Lifeguard Tower", "Welcome Sign", "Parking", "Beacon"}
KIND_RANK = {"landmark": 0, "place": 1, "gov": 1, "leisure": 1, "hotel": 1, "transport": 2, "nightclub": 2, "airport": 0, "golf": 1, "marina": 2}
PLACES = [(vca_to_world(p["x"], p["y"]), p["n"], p["k"]) for p in VCA_PINS.values()
          if p.get("k") in LABEL_KINDS and p.get("n") and p["n"] not in GENERIC_NAMES and len(p["n"]) <= 30 and "x" in p]
STREET_LINES = {name: [[vca_to_world(line[i], line[i + 1]) for i in range(0, len(line), 2)] for line in lines] for name, lines in STREETS.items()}

def fraction(cx, cy, mpp, wx, wy): return (0.5 + (wx - cx) / (CSS_W * mpp), 0.5 - (wy - cy) / (CSS_H * mpp))
def inside(f, margin=0.04): return margin <= f[0] <= 1 - margin and margin <= f[1] <= 1 - margin

def street_labels(cx, cy, mpp, avoid):
    candidates = {}
    for name, lines in STREET_LINES.items():
        base = name.replace(" North", "").replace(" South", "").replace(" East", "").replace(" West", "")
        for line in lines:
            for a, b in zip(line, line[1:]):
                fa, fb = fraction(cx, cy, mpp, *a), fraction(cx, cy, mpp, *b)
                if not (inside(fa, 0.07) and inside(fb, 0.07)): continue
                dx, dy = (fb[0] - fa[0]) * CSS_W, (fb[1] - fa[1]) * CSS_H
                length = math.hypot(dx, dy)
                if length < max(70, len(base) * 6.5) or length <= candidates.get(base, (0,))[0]: continue
                angle = math.degrees(math.atan2(dy, dx))
                if angle > 90: angle -= 180
                if angle <= -90: angle += 180
                candidates[base] = (length, ((fa[0] + fb[0]) / 2, (fa[1] + fb[1]) / 2), angle)
    chosen = []
    for base, (length, middle, angle) in sorted(candidates.items(), key=lambda item: -item[1][0]):
        point = (middle[0] * CSS_W, middle[1] * CSS_H)
        if any(math.hypot(point[0] - q[0], point[1] - q[1]) < 90 for q in avoid + [c[3] for c in chosen]): continue
        chosen.append((middle, angle, base, point))
        if len(chosen) == 6: break
    return [[round(m[0], 4), round(m[1], 4), round(a, 1), n] for m, a, n, _ in chosen], [c[3] for c in chosen]

def place_labels(cx, cy, mpp, avoid, excluded_names):
    found = []
    for (wx, wy), name, kind in PLACES:
        f = fraction(cx, cy, mpp, wx, wy)
        if not inside(f, 0.06) or name in excluded_names: continue
        point = (f[0] * CSS_W, f[1] * CSS_H)
        found.append((KIND_RANK.get(kind, 3), math.hypot(point[0] - CSS_W / 2, point[1] - CSS_H / 2), f, name, point))
    chosen = []
    for rank, distance, f, name, point in sorted(found):
        if any(math.hypot(point[0] - q[0], point[1] - q[1]) < 70 for q in avoid + [c[2] for c in chosen]): continue
        if any(c[1] == name for c in chosen): continue
        chosen.append((f, name, point))
        if len(chosen) == 5: break
    # labels run right of their dot; "r" flips one left when its text would leave the image
    return [[round(f[0], 4), round(f[1], 4), n] + (["r"] if f[0] * CSS_W + 14 + len(n) * 6.9 > CSS_W - 6 else []) for f, n, _ in chosen]

def nearest_road(wx, wy, limit=70):
    best = None
    for name, lines in STREET_LINES.items():
        for line in lines:
            for (ax, ay), (bx, by) in zip(line, line[1:]):
                vx, vy = bx - ax, by - ay
                t = max(0, min(1, ((wx - ax) * vx + (wy - ay) * vy) / (vx * vx + vy * vy or 1)))
                distance = math.hypot(wx - ax - t * vx, wy - ay - t * vy)
                if distance < limit and (best is None or distance < best[0]): best = (distance, name)
    return best and best[1]

def view_for(cx, cy, mpp, focus, points, excluded_names):
    key = hashlib.sha1(f"{round(cx)}|{round(cy)}|{mpp:.2f}".encode()).hexdigest()[:10]
    marks = [[round(f[0], 4), round(f[1], 4), kind] for kind, f in ((kind, fraction(cx, cy, mpp, *xy)) for kind, xy in points) if inside(f, 0.02)]
    avoid = [(m[0] * CSS_W, m[1] * CSS_H) for m in marks]
    streets, street_points = street_labels(cx, cy, mpp, avoid)
    view = {"img": f"maps/{key}.webp", "focus": focus, "marks": marks, "streets": streets,
            "places": place_labels(cx, cy, mpp, avoid + street_points, excluded_names), "scaleM": round(CSS_W * mpp)}
    road = nearest_road(*dict(points)[focus])
    if road: view["road"] = road
    return key, (cx, cy, mpp), view

def views_for(start_xy, spots_xy, excluded_names):
    """One crop when every point fits at FIT_MAX_MPP or closer, else one crop per point."""
    points = ([("pin", start_xy)] if start_xy else []) + [(i + 1, xy) for i, xy in enumerate(spots_xy)]
    xs, ys = [p[1][0] for p in points], [p[1][1] for p in points]
    fit_mpp = max((max(xs) - min(xs)) / (CSS_W * 0.8), (max(ys) - min(ys)) / (CSS_H * 0.8), DEFAULT_MPP)
    if fit_mpp <= FIT_MAX_MPP:
        return [view_for((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, round(fit_mpp, 2), points[0][0], points, excluded_names)]
    return [view_for(xy[0], xy[1], DEFAULT_MPP, kind, points, excluded_names) for kind, xy in points]

def build(start, spots, start_label, link):
    """-> (positions.json entry, [(crop key, crop, view)])"""
    entry, names, links, spots_xy = {}, set(filter(None, [start_label])), [], []
    start_xy = None
    if start:
        start_xy, name, start_link = resolve(start); names.add(name); links.append(start_link)
        entry["pos"], entry["label"] = world_to_poster(*start_xy), start_label
    for reference, label in spots:
        xy, name, spot_link = resolve(reference); names |= {name, label}; links.append(spot_link); spots_xy.append(xy)
        entry.setdefault("spots", []).append(world_to_poster(*xy) + [label])
    if link or links[0]: entry["link"] = link or links[0]
    if link: entry["linkAll"] = True
    return entry, views_for(start_xy, spots_xy, names)

# ── tiles: a minimal PMTiles v3 reader over HTTP ranges, each tile cached as a file ──
class Tiles:
    def __init__(self):
        (CACHE / "tiles").mkdir(parents=True, exist_ok=True)
        header = self._cached_bytes("tiles/head.bin", 0, 16384)
        fields = struct.unpack_from("<QQQQQQQQ", header, 8)
        self.root = self._directory(header[fields[0]:fields[0] + fields[1]])
        self.leaves = self._cached_bytes("tiles/leaves.bin", fields[4], fields[5])
        self.data_offset, self.leaf_cache = fields[6], {}

    def _cached_bytes(self, name, start, length):
        path = CACHE / name
        if not path.exists(): path.write_bytes(http_get(TILES_URL, byte_range=(start, length)))
        return path.read_bytes()

    @staticmethod
    def _directory(raw):
        data, i = gzip.decompress(raw), 0
        def varint():
            nonlocal i
            result = shift = 0
            while True:
                byte = data[i]; i += 1; result |= (byte & 0x7F) << shift; shift += 7
                if byte < 0x80: return result
        count, ids, last = varint(), [], 0
        for _ in range(count): last += varint(); ids.append(last)
        runs = [varint() for _ in range(count)]; lengths = [varint() for _ in range(count)]; offsets = []
        for k in range(count):
            value = varint()
            offsets.append(offsets[k - 1] + lengths[k - 1] if value == 0 and k > 0 else value - 1)
        return list(zip(ids, runs, lengths, offsets))

    @staticmethod
    def _tile_id(z, x, y):
        tile_id, size = sum(4 ** t for t in range(z)), 2 ** z // 2
        while size > 0:
            rx, ry = int(x & size > 0), int(y & size > 0)
            tile_id += size * size * ((3 * rx) ^ ry)
            if ry == 0:
                if rx == 1: x, y = size - 1 - x, size - 1 - y
                x, y = y, x
            size //= 2
        return tile_id

    def _locate(self, z, x, y):
        tile_id, entries = self._tile_id(z, x, y), self.root
        for _ in range(4):
            low, high, best = 0, len(entries) - 1, None
            while low <= high:
                middle = (low + high) // 2
                if entries[middle][0] <= tile_id: best, low = entries[middle], middle + 1
                else: high = middle - 1
            if not best: return None
            first_id, run, length, offset = best
            if run == 0:
                if offset not in self.leaf_cache: self.leaf_cache[offset] = self._directory(self.leaves[offset:offset + length])
                entries = self.leaf_cache[offset]; continue
            return (offset, length) if tile_id < first_id + run else None
        return None

    def path(self, z, x, y): return CACHE / f"tiles/t_{z}_{x}_{y}.jpg"

    def prefetch(self, tiles, max_gap=48_000, max_span=3_000_000):
        """Fetch missing tiles in few merged range requests; an empty file marks a tile that doesn't exist (sea)."""
        wanted = []
        for z, x, y in set(tiles):
            if self.path(z, x, y).exists(): continue
            located = self._locate(z, x, y)
            if located is None: self.path(z, x, y).write_bytes(b""); continue
            wanted.append((*located, self.path(z, x, y)))
        groups = []
        for item in sorted(wanted):
            if groups and item[0] - sum(groups[-1][-1][:2]) <= max_gap and item[0] + item[1] - groups[-1][0][0] <= max_span: groups[-1].append(item)
            else: groups.append([item])
        for group in groups:
            start = group[0][0]; blob = http_get(TILES_URL, byte_range=(self.data_offset + start, max(o + l for o, l, _ in group) - start))
            for offset, length, path in group: path.write_bytes(blob[offset - start:offset - start + length])

def tiles_for(cx, cy, mpp):
    zoom, metres_per_device_px = 8, mpp / DEVICE_SCALE
    while zoom < 17 and 96 / 2 ** (zoom - 8) > metres_per_device_px * 1.15: zoom += 1  # tile native m/px = 96 / 2^(z-8)
    n = 2 ** (zoom - 8)
    tx, ty = (127 + (cx + 15872) / 24576) * n, (127 + (13312 - cy) / 24576) * n
    tile_m = 24576 / n; half_x, half_y = CSS_W * mpp / 2 / tile_m, CSS_H * mpp / 2 / tile_m
    return zoom, tx, ty, [(zoom, x, y) for y in range(int(ty - half_y), int(ty + half_y) + 1) for x in range(int(tx - half_x), int(tx + half_x) + 1)]

def chromium():
    candidates = [os.environ.get("STREETVIEWS_CHROME"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for root in (os.environ.get("PLAYWRIGHT_BROWSERS_PATH"), os.path.expanduser("~/Library/Caches/ms-playwright"), os.path.expanduser("~/.cache/ms-playwright"), "/opt/pw-browsers"):
        if root: candidates += sorted(glob.glob(f"{root}/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell"), reverse=True)
    found = next((c for c in candidates if c and os.access(c, os.X_OK)), None)
    if not found: raise SystemExit("streetviews.py: no headless Chromium; install Google Chrome, run `npm run test:install`, or set STREETVIEWS_CHROME")
    return found

def render(crops, out_dir):
    """Draw each crop's tiles at 1200x750 in headless Chromium, then cwebp it to out_dir/<key>.webp (skips existing)."""
    todo = {key: crop for key, crop in crops.items() if not (out_dir / f"{key}.webp").exists()}
    if not todo: return
    tiles, browser, work = Tiles(), chromium(), CACHE / "render"
    work.mkdir(parents=True, exist_ok=True)
    tiles.prefetch([tile for crop in todo.values() for tile in tiles_for(*crop)[3]])
    width, height = int(CSS_W * DEVICE_SCALE), int(CSS_H * DEVICE_SCALE)
    for key, (cx, cy, mpp) in todo.items():
        zoom, tx, ty, needed = tiles_for(cx, cy, mpp)
        k = (24576 / 2 ** (zoom - 8) / 256) / (mpp / DEVICE_SCALE)  # device px per tile px
        images = "".join(f'<img src="file://{tiles.path(z, x, y)}" style="position:absolute;left:{(x - tx) * 256 * k + width / 2:.2f}px;top:{(y - ty) * 256 * k + height / 2:.2f}px;'
                         f'width:{256 * k + 0.7:.2f}px;height:{256 * k + 0.7:.2f}px">' for z, x, y in needed if tiles.path(z, x, y).stat().st_size)
        page, png = work / "crop.html", work / f"{key}.png"
        page.write_text(f'<html><body style="margin:0;background:#3f8fae;overflow:hidden"><div style="position:relative;width:{width}px;height:{height}px;overflow:hidden">{images}</div></body></html>')
        png.unlink(missing_ok=True)
        subprocess.run([browser, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1",
                        f"--user-data-dir={work / 'profile'}", f"--screenshot={png}", f"--window-size={width},{height}", "file://" + str(page)], capture_output=True, check=False)
        if not png.exists() or png.stat().st_size < 10_000: raise SystemExit(f"streetviews.py: {browser} rendered no screenshot for {key}")
        subprocess.run(["cwebp", "-quiet", "-q", str(WEBP_QUALITY), "-m", "6", str(png), "-o", str(out_dir / f"{key}.webp")], check=True)

# ── the data files: one entry per line ──
def plain_numbers(value):
    if isinstance(value, float) and value.is_integer(): return int(value)
    if isinstance(value, list): return [plain_numbers(each) for each in value]
    if isinstance(value, dict): return {key: plain_numbers(each) for key, each in value.items()}
    return value

def upsert(file_name, top_key, entries):
    """Replace or append PLAN's lines in a data file; every other line stays as it is."""
    path = DATA / file_name
    lines = path.read_text().rstrip("\n").split("\n")
    if lines[:2] != ["{", f'"{top_key}": {{'] or lines[-2:] != ["}", "}"]: raise SystemExit(f"streetviews.py: unexpected layout in {file_name}")
    before = json.loads("\n".join(lines))[top_key]
    rows = {json.loads("{" + line.rstrip(",") + "}").popitem()[0]: line.rstrip(",") for line in lines[2:-2]}
    for key, value in entries.items():
        rows[key] = f'"{key}": {json.dumps(plain_numbers(value), ensure_ascii=False, separators=(",", ":"))}'
    path.write_text("\n".join(lines[:2] + [",\n".join(rows.values()), "}", "}"]) + "\n")
    after = json.loads(path.read_text())[top_key]
    assert all(after[key] == value for key, value in before.items() if key not in entries) and all(after[key] == plain_numbers(v) for key, v in entries.items())

def main():
    positions, street_views, crops = {}, {}, {}
    for step_id, plan in PLAN.items():
        positions[step_id], views = build(*plan)
        street_views[step_id] = [view for _, _, view in views]
        crops.update({key: crop for key, crop, _ in views})
    if "--plan" in sys.argv:
        for step_id in PLAN: print(step_id, json.dumps(positions[step_id], ensure_ascii=False), [v["img"] for v in street_views[step_id]])
        return
    if "--verify" in sys.argv:
        problems = []
        saved_positions = json.loads((DATA / "positions.json").read_text())["positions"]
        saved_views = json.loads((DATA / "streetviews.json").read_text())["streetViews"]
        for step_id in PLAN:
            if saved_positions.get(step_id) != plain_numbers(positions[step_id]): problems.append(f"positions.json {step_id} differs from a fresh run")
            if saved_views.get(step_id) != plain_numbers(street_views[step_id]): problems.append(f"streetviews.json {step_id} differs from a fresh run")
        problems += [f"missing public/maps/{key}.webp" for key in crops if not (MAPS / f"{key}.webp").exists()]
        # the Mac guide's generator made wtvc's crop: same key, marks and streets, and a byte-identical re-render
        legacy_id, start, spots, label = LEGACY_CHECK
        _, legacy_views = build(start, spots, label, None)
        legacy_key, legacy_crop, legacy_view = legacy_views[0]
        saved = saved_views[legacy_id][0]
        if [legacy_view[k] for k in ("img", "marks", "streets")] != [saved[k] for k in ("img", "marks", "streets")]: problems.append(f"{legacy_id}: overlays no longer match the Mac guide's")
        sample = {legacy_key: legacy_crop, **dict(list(crops.items())[:2])}
        check_dir = CACHE / "verify"; check_dir.mkdir(parents=True, exist_ok=True)
        for old in check_dir.glob("*.webp"): old.unlink()
        render(sample, check_dir)
        problems += [f"{key}.webp re-renders differently" for key in sample if (check_dir / f"{key}.webp").read_bytes() != (MAPS / f"{key}.webp").read_bytes()]
        print("\n".join(problems) or f"verify: {len(PLAN)} steps, {len(crops)} crops match a fresh run; {', '.join(sample)} re-render byte-identical")
        sys.exit(1 if problems else 0)
    render(crops, MAPS)
    upsert("positions.json", "positions", positions)
    upsert("streetviews.json", "streetViews", street_views)
    print(f"{len(PLAN)} steps, {len(crops)} crops; data files updated")

if __name__ == "__main__":
    main()
