"""Computes every on-screen figure from data/prices.json and checks each claim. Exit 1 if any fails."""
import json, math, sys, pathlib
d = json.loads((pathlib.Path(__file__).parent / "prices.json").read_text())
b = d["base"]; oz = b["invest"] / b["price"]
rows, ok = [], True
def check(kind, val, shown):
    if kind == "more_than": return val >= shown                      # shown is val rounded DOWN
    return abs(val - shown) / shown <= 0.05                           # "about": within 5%
rows.append(("1971 base", b["fixDate"], f"${b['price']:.2f}", f"{oz:.4f} oz", "~27 oz", abs(oz-27) < 0.5))
for p in d["points"]:
    v = oz * p["price"]; good = check(p["claim"], v, p["shown"]); ok &= good
    floor_k = math.floor(v / 1000) * 1000
    rows.append((str(p["year"]), p["fixDate"], f"${p['price']:,.2f}", f"${v:,.2f} (floor ${floor_k:,})",
                 ("> $" if p["claim"] == "more_than" else "~ $") + f"{p['shown']:,}", good))
t = d["today"]
for lab, px in (("today low", t["spotLow"]), ("today high", t["spotHigh"])):
    v = oz * px; m = px / b["price"]
    good = 95000 <= v <= 105000 and 95 <= m <= 105; ok &= good
    rows.append((lab, t["date"], f"${px:,.2f}", f"${v:,.2f} = {m:.1f}x", "~ $100,000 = ~100x", good))
w = [12, 11, 11, 34, 20]
print("  ".join(h.ljust(n) for h, n in zip(["point", "fix date", "price/oz", "computed", "on screen"], w)) + "  ok")
for r in rows: print("  ".join(str(c).ljust(n) for c, n in zip(r[:5], w)) + "  " + ("PASS" if r[5] else "FAIL"))
print("\nALL CLAIMS HOLD" if ok else "\nA CLAIM FAILS: fix the text before rendering"); sys.exit(0 if ok else 1)
