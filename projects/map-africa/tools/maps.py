"""Africa colonial map snapshots -> PNG (Lambert azimuthal equal-area).
Border data: historical-basemaps by A. Ourednik (GPL-3.0). Sovereign fixes below are manual corrections."""
import json, sys, os, numpy as np, cv2
SRC = sys.argv[1]; OUT = sys.argv[2]
W, H, SS = 1080, 1240, 2
LON0, LAT0 = np.radians(18), np.radians(4)
COL = {'UK': '#e46f8a', 'FR': '#4f86e0', 'PT': '#2bb3a3', 'BE': '#f0bf3c', 'DE': '#9a6ad6', 'IT': '#62c06a', 'ES': '#f08a3c', 'OT': '#b5523f', 'IND': '#d8d1c2'}
OCEAN, OUTSIDE, LINE = '#0f2238', '#1e3550', '#0f2238'
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (4, 2, 0))
def proj(lon, lat):
    l, p = np.radians(lon) - LON0, np.radians(lat)
    k = np.sqrt(2 / (1 + np.sin(LAT0) * np.sin(p) + np.cos(LAT0) * np.cos(p) * np.cos(l)))
    x = k * np.cos(p) * np.sin(l); y = k * (np.cos(LAT0) * np.sin(p) - np.sin(LAT0) * np.cos(p) * np.cos(l))
    S = 860
    return W / 2 + x * S, H / 2 - y * S + 10
def key_of(sub):
    s = (sub or '')
    for k, words in [('UK', ['United Kingdom', 'Great Britain', 'British']), ('FR', ['France', 'French']), ('PT', ['Portug']), ('BE', ['Belg']), ('DE', ['German']), ('IT', ['Ital']), ('ES', ['Spain', 'Spanish']), ('OT', ['Ottoman'])]:
        if any(w in s for w in words): return k
    return 'IND'
FIX = {
    1880: {'Cape Colony': 'UK', 'Natal': 'UK', 'Lagos': 'UK', 'Sierra Leone': 'UK', 'Gambia': 'UK', 'Basutoland': 'UK', 'Griqualand West': 'UK', 'Portuguese Guinea': 'PT'},
    1914: {'Portuguese Guinea': 'PT', 'Gambia, The': 'UK', 'Sierra Leone': 'UK', 'Uganda': 'UK', 'Lesotho': 'UK', 'Swaziland': 'UK', 'Tunisia': 'FR', 'Morocco': 'FR'},
    1938: {'Malawi': 'UK', 'Togo': 'FR', 'Tunisia': 'FR', 'Libya': 'IT', 'Sudan': 'UK', 'French Somaliland': 'FR', 'Guinea-Bissau': 'PT', 'Gambia, The': 'UK', 'Burundi': 'BE'},
    1960: {'Angola': 'PT', 'Mozambique': 'PT', 'Guinea-Bissau': 'PT', 'Kenya': 'UK', 'Uganda': 'UK', 'Tanzania, United Republic of': 'UK', 'Zambia': 'UK', 'Malawi': 'UK', 'Zimbabwe': 'UK', 'Botswana': 'UK', 'Lesotho': 'UK', 'Swaziland': 'UK', 'Sierra Leone': 'UK', 'Gambia, The': 'UK', 'Algeria': 'FR', 'Rwanda': 'BE', 'Burundi': 'BE', 'Djibouti': 'FR'},
    1970: {'Angola': 'PT', 'Mozambique': 'PT', 'Guinea-Bissau': 'PT', 'Western Sahara': 'ES', 'Djibouti': 'FR'},
}
def in_africa(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    best = max(polys, key=lambda p: len(p[0])); a = np.array(best[0]); x, y = a[:, 0].mean(), a[:, 1].mean()
    return (-20 < x < 52 and -36 < y < 37.5 and not (y > 29.5 and x > 34) and not (x > 40 and y > 12.5)) or (42 < x < 51 and -26 < y < -11)
def render(year, srcyear):
    d = json.load(open(f'{SRC}/world_{srcyear}.geojson'))
    img = np.full((H * SS, W * SS, 3), hx(OCEAN), np.uint8)
    stats = {}
    layers = []
    for f in d['features']:
        g = f['geometry']
        if not g: continue
        p = f['properties']; name = p.get('NAME') or ''
        af = in_africa(g)
        k = FIX.get(year, {}).get(name) or key_of(p.get('SUBJECTO') or name)
        if not af: k = None
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        pts = []
        for poly in polys:
            for ring in poly[:1]:
                a = np.array(ring)[:, :2]
                if a[:, 1].max() < -45 or a[:, 1].min() > 72: continue
                X, Y = proj(a[:, 0], a[:, 1])
                pts.append(np.stack([X * SS, Y * SS], 1).astype(np.int32))
        layers.append((k, pts))
        if k: stats[k] = stats.get(k, 0) + 1
    for k, pts in sorted(layers, key=lambda z: z[0] is not None):
        if not pts: continue
        cv2.fillPoly(img, pts, hx(COL[k]) if k else hx(OUTSIDE), cv2.LINE_AA)
        cv2.polylines(img, pts, True, hx(LINE), 2 * SS if k else SS, cv2.LINE_AA)
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
    px = {k: int(np.all(np.abs(img.astype(int) - hx(c)) < 6, axis=2).sum()) for k, c in COL.items()}
    tot = sum(px.values()); EU = ['UK', 'FR', 'PT', 'BE', 'DE', 'IT', 'ES']
    SHARE[year] = {'eu': round(100 * sum(px[k] for k in EU) / tot, 1), **{k: round(100 * px[k] / tot, 1) for k in px}}
    cv2.imwrite(f'{OUT}/africa_{year}.png', img)
    print(year, stats)
SHARE = {}
for y, s in [(1880, 1880), (1914, 1914), (1938, 1938), (1960, 2010), (1970, 2010), (2010, 2010)]:
    render(y, s)
json.dump(SHARE, open(f'{OUT}/../share.json', 'w'), indent=1); print(SHARE)
