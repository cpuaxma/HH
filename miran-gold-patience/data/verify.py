#!/usr/bin/env python3
"""Computes every number the film shows from data/prices.json, checks each
on-screen claim against the brief, and prints the verification table.

Writes:
  src/data.generated.json   numbers the Remotion captions and counter use
  docs/verification.md      the table, with sources

Exit code 1 (and nothing written) if any claim fails, so a render can't go out
with a number the data doesn't support.

Usage: python3 data/verify.py
"""
import json
import math
import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = json.load(open(os.path.join(ROOT, 'data', 'prices.json')))

inv = P['investment_usd']
base = P['base']['price']
oz = inv / base

def floor_to(x, step):
    return int(math.floor(x / step) * step)

def round_to(x, step):
    return int(round(x / step) * step)

def usd(n):
    return f'${n:,.0f}'

rows = []          # for the table
claims = {}        # for the film
failures = []

# The claims exactly as the brief writes them on screen.
BRIEF = {
    1980: ('more_than', 15000),
    2000: ('about', 7300),
    2010: ('more_than', 37000),
    2020: ('more_than', 50000),
    2025: ('more_than', 116000),
}
STEP = {1980: 1000, 2000: 100, 2010: 1000, 2020: 1000, 2025: 1000}

claims['ounces'] = round(oz, 2)
claims['ouncesAbout'] = round(oz)
claims['basePriceRounded'] = int(base)  # "$37"
if claims['ouncesAbout'] != 27 or int(base) != 37:
    failures.append('1971 caption: expected $37 and about 27 oz')

for y in P['years']:
    yr = y['year']
    kind, brief_val = BRIEF[yr]
    value = oz * y['price']
    alt = oz * y['brief_price']
    if kind == 'more_than':
        shown = floor_to(value, STEP[yr])
        ok = shown == brief_val and value > brief_val and alt > brief_val
    else:
        shown = round_to(value, STEP[yr])
        ok = shown == brief_val and round_to(alt, STEP[yr]) == brief_val
    if not ok:
        failures.append(f'{yr}: computed {value:,.2f} does not support the brief claim {kind} {brief_val:,}')
    claims[str(yr)] = {'value': round(value, 2), 'shown': shown, 'kind': kind}
    rows.append((str(yr), y['date'], y['brief_price'], y['price'], value, alt,
                 ('more than ' if kind == 'more_than' else 'about ') + usd(shown),
                 'OK' if ok else 'FAIL', y['status'], y['sources']))

live = P['live']
today_val = oz * live['price']
mult = today_val / inv
lo, hi = P['thresholds']['today_value']
mlo, mhi = P['thresholds']['today_multiple']
today_ok = lo <= today_val <= hi and mlo <= mult <= mhi
if not today_ok:
    failures.append(f'Today: {today_val:,.0f} / {mult:.1f}x is outside the "~$100,000 / ~100x" band; rewrite the caption')
claims['today'] = {'value': round(today_val, 2), 'shown': round_to(today_val, 1000) if today_ok else None,
                   'multiple': round(mult, 2), 'multipleShown': round(mult) if today_ok else None,
                   'spot': live['price'], 'asOf': live['as_of']}
# The gold price at which "~$100,000" / "~100x" would stop holding.
band = (lo / oz, hi / oz)

# ── table ────────────────────────────────────────────────────────────────────
lines = []
lines.append('# Verification table\n')
lines.append(f'Investment ${inv:,} at ${base} (LBMA PM, {P["base"]["date"]}) = **{oz:.4f} oz**. '
             'Values = ounces x price. "More than" claims are rounded down.\n')
lines.append('| Era | Price date | Brief price | Price used | Value (price used) | Value (brief price) | On screen | Check | Status |')
lines.append('|---|---|---|---|---|---|---|---|---|')
lines.append(f'| 1971 (base) | {P["base"]["date"]} | $37.38 | ${base} | ${inv:,} = {oz:.2f} oz | same | $37 = about {round(oz)} oz | OK | {P["base"]["status"]} |')
for r in rows:
    lines.append(f'| {r[0]} | {r[1]} | ${r[2]:,.2f} | ${r[3]:,.2f} | ${r[4]:,.2f} | ${r[5]:,.2f} | {r[6]} | {r[7]} | {r[8]} |')
lines.append(f'| Today | {live["as_of"]} (spot) | ~$3,730-3,780 | ${live["price"]:,.2f} | ${today_val:,.2f} = {mult:.2f}x | n/a | '
             f'about ${round_to(today_val, 1000):,} = about {round(mult)}x | {"OK" if today_ok else "FAIL"} | spot, re-check before posting |')
lines.append('')
lines.append(f'"~$100,000" and "~100x" hold while spot is between **${band[0]:,.0f} and ${band[1]:,.0f}**.\n')
lines.append('## Notes\n')
for y in P['years']:
    lines.append(f'- **{y["year"]}:** {y["note"]}')
lines.append(f'- **Today:** {live["note"]}')
lines.append('- **Source limits:** the official LBMA/ICE archive is licensed and the network here blocks direct page fetches, '
             'so every figure was checked through search results quoting the pages below. None is from memory.\n')
lines.append('## Sources\n')
def src(label, items):
    lines.append(f'- **{label}:** ' + '; '.join(f'[{s["name"]}]({s["url"]})' for s in items))
src('1970 base', P['base']['sources'])
for y in P['years']:
    src(str(y['year']), y['sources'])
src('Today', live['sources'])
table = '\n'.join(lines) + '\n'

print(table)
if failures:
    print('FAILED:\n  ' + '\n  '.join(failures), file=sys.stderr)
    sys.exit(1)

os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True)
open(os.path.join(ROOT, 'docs', 'verification.md'), 'w').write(table)
json.dump(claims, open(os.path.join(ROOT, 'src', 'data.generated.json'), 'w'), indent=2)
print('All claims hold. Wrote src/data.generated.json and docs/verification.md')
