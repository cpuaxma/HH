"""Single source of truth for every number in the video.

python3 scripts/compute.py [--spot PRICE] [--spot-low P] [--spot-high P]
Writes data/computed.json (read by the Remotion project) and deliverables/data-table.md.
Exits non-zero if any spoken claim no longer holds.
"""
import argparse, json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
d = json.loads((ROOT / 'data/prices.json').read_text())
ap = argparse.ArgumentParser()
ap.add_argument('--spot', type=float, default=d['spot']['price'])
ap.add_argument('--spot-low', type=float, default=d['spot']['low_quote'])
ap.add_argument('--spot-high', type=float, default=d['spot']['high_quote'])
a = ap.parse_args()

inv, base = d['investment_usd'], d['base']['price']
oz = inv / base
floor_k = lambda v: math.floor(v / 1000) * 1000          # "more than X thousand"
near = lambda v, step: round(v / step) * step             # "about X"
val = {y['year']: oz * y['price'] for y in d['years']}

# Claims exactly as spoken. kind: 'gt' = "أكثر من" (must be <= value, rounded DOWN), 'about' = "نحو" (within tolerance)
claims = [
    dict(id='oz_price', text='الأونصة بنحو 37 دولارًا', kind='about', claim=37, value=base, tol=0.03),
    dict(id='ounces', text='نحو 27 أونصة', kind='about', claim=27, value=oz, tol=0.03),
    dict(id='y1980', text='أكثر من 15 ألف دولار (1980)', kind='gt', claim=15000, value=val[1980]),
    dict(id='y2000', text='نحو 7,300 دولار (2000)', kind='about', claim=7300, value=val[2000], tol=0.02),
    dict(id='y2010', text='أكثر من 37 ألفًا (2010)', kind='gt', claim=37000, value=val[2010]),
    dict(id='y2020', text='أكثر من 50 ألفًا (2020)', kind='gt', claim=50000, value=val[2020]),
    dict(id='y2025', text='أكثر من 116 ألف دولار (2025)', kind='gt', claim=116000, value=val[2025]),
]
today = oz * a.spot
mult = today / inv
lo, hi = oz * a.spot_low, oz * a.spot_high
claims += [
    dict(id='today', text='نحو 100 ألف دولار (اليوم)', kind='band', claim=100000, value=today, band=(95000, 105000), range=(lo, hi)),
    dict(id='multiple', text='نحو 100 ضعف', kind='band', claim=100, value=mult, band=(95, 105), range=(lo / inv, hi / inv)),
    dict(id='dip2026', text='تراجع 2026', kind='lt', claim=val[2025], value=today),
]
ok_all = True
for c in claims:
    k = c['kind']
    if k == 'gt':   c['ok'] = c['value'] >= c['claim'] and floor_k(c['value']) == c['claim']
    elif k == 'about': c['ok'] = abs(c['value'] - c['claim']) / c['claim'] <= c['tol']
    elif k == 'band':  c['ok'] = c['band'][0] <= c['value'] <= c['band'][1] and c['band'][0] <= c['range'][0] and c['range'][1] <= c['band'][1]
    elif k == 'lt':    c['ok'] = c['value'] < c['claim']
    ok_all &= c['ok']

# What the on-screen counter lands on in each scene (display strings use English digits)
fmt = lambda v: f"${v:,.0f}"
counter = {
    's1': dict(to=1000, label='$1,000'),
    's2': dict(to=1000, label='1971 | $37/oz | ~27 oz'),
    's3': dict(from_=1000, to=floor_k(val[1980]), label=f"{fmt(floor_k(val[1980]))}+"),
    's4': dict(from_=floor_k(val[1980]), to=near(val[2000], 100), label=f"~{fmt(near(val[2000], 100))}"),
    's5a': dict(from_=near(val[2000], 100), to=floor_k(val[2010]), label=f"{fmt(floor_k(val[2010]))}+"),
    's5b': dict(from_=floor_k(val[2010]), to=floor_k(val[2020]), label=f"{fmt(floor_k(val[2020]))}+"),
    's6': dict(from_=floor_k(val[2020]), to=floor_k(val[2025]), label=f"{fmt(floor_k(val[2025]))}+"),
    's7': dict(from_=floor_k(val[2025]), to=near(today, 1000), label=f"~{fmt(near(today, 1000))}", multiple=f"~{round(mult)}x"),
}
out = dict(ounces=oz, values={str(k): v for k, v in val.items()}, today=today, multiple=mult, spot=a.spot,
           counter=counter, claims=claims, all_claims_hold=ok_all)
(ROOT / 'data/computed.json').write_text(json.dumps(out, ensure_ascii=False, indent=2))

rows = [f"| Purchase | {d['base']['date']} | ${base:,.2f} | {oz:.4f} oz | $1,000.00 | — | " + '<br>'.join(f"[{s['name']}]({s['url']})" for s in d['base']['sources']) + ' |']
spoken = {1980: 'أكثر من 15 ألف', 2000: 'نحو 7,300', 2010: 'أكثر من 37 ألفًا', 2020: 'أكثر من 50 ألفًا', 2025: 'أكثر من 116 ألف'}
for y in d['years']:
    rows.append(f"| {y['year']} | {y['date']} | ${y['price']:,.2f} | × {oz:.4f} | ${val[y['year']]:,.2f} | {spoken[y['year']]} | " + '<br>'.join(f"[{s['name']}]({s['url']})" for s in y['sources']) + ' |')
s = d['spot']
rows.append(f"| Today | {s['date']} | ${a.spot:,.2f} (quotes ${a.spot_low:,.2f}–${a.spot_high:,.2f}) | × {oz:.4f} | ${today:,.2f} (range ${lo:,.0f}–${hi:,.0f}); {mult:.1f}x | نحو 100 ألف / نحو 100 ضعف | " + '<br>'.join(f"[{x['name']}]({x['url']})" for x in s['sources']) + ' |')
ctab = '\n'.join(f"| {c['text']} | {c['claim']:,} | {c['value']:,.2f} | {'PASS' if c['ok'] else 'FAIL'} |" for c in claims if c['kind'] != 'lt')
ctab += f"\n| تراجع 2026 (today below end-2025) | < ${val[2025]:,.2f} | {today:,.2f} ({(today / val[2025] - 1) * 100:.1f}%) | {'PASS' if claims[-1]['ok'] else 'FAIL'} |"
md = f"""# Data verification table

Computed by `scripts/compute.py` from `data/prices.json`. $1,000 / ${base} = **{oz:.4f} oz**.
Year-end = last LBMA Gold Price PM of the year. No PM auction is usually held on 31 Dec, so dates are 28-30 Dec where noted.

| Point | Fix date | Price/oz | Ounces | Value | Spoken | Sources |
|---|---|---|---|---|---|---|
""" + '\n'.join(rows) + f"""

## Spoken claims check

| Claim | Claimed | Computed | Result |
|---|---|---|---|
{ctab}

**All claims hold: {'YES' if ok_all else 'NO'}**

## On-screen counter landing values
""" + '\n'.join(f"- {k}: {v['label']}" for k, v in counter.items()) + '\n'
(ROOT / 'deliverables/data-table.md').write_text(md)
print(md)
raise SystemExit(0 if ok_all else 1)
