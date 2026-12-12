# Data verification table

Computed by `scripts/compute.py` from `data/prices.json`. $1,000 / $37.38 = **26.7523 oz**.
Year-end = last LBMA Gold Price PM of the year. No PM auction is usually held on 31 Dec, so dates are 28-30 Dec where noted.

| Point | Fix date | Price/oz | Ounces | Value | Spoken | Sources |
|---|---|---|---|---|---|---|
| Purchase | 1970-12-31 | $37.38 | 26.7523 oz | $1,000.00 | — | [SD Bullion daily LBMA fix table 1970 (31 Dec 1970: 37.38 / 37.38)](https://sdbullion.com/gold-prices-1970)<br>[SimianX year-end LBMA PM table (1970 row: 37.38)](https://www.simianx.ai/stories/gold-price-by-year-every-year-1971-2026-table)<br>[countryeconomy.com London fixing 15:30, Dec 1970 monthly 37.37 (consistent)](https://countryeconomy.com/raw-materials/gold?year=1970) |
| 1980 | 1980-12-30 | $589.75 | × 26.7523 | $15,777.15 | أكثر من 15 ألف | [SD Bullion daily fix table (30 Dec 1980: 587.00 AM / 589.75 PM; 31 Dec AM only 589.50)](https://sdbullion.com/gold-prices-1980)<br>[gold.de 1980 history (last price 30.12.1980: 589.75)](https://www.gold.de/kurse/goldpreis/entwicklung/1980/)<br>[goldprice.com yearly table (1980 close 589.75, LBMA fix pre-2015)](https://goldprice.com/gold-price-history) |
| 2000 | 2000-12-28 | $274.45 | × 26.7523 | $7,342.16 | نحو 7,300 | [goldpriceoz London fixing 2000 (28-Dec-00 AM 274.60 / PM 274.45; 29-Dec AM 272.65, no PM)](https://www.goldpriceoz.com/historical-london-gold-fixing/2000.html)<br>[SD Bullion daily fix table (28 Dec 2000: 274.60 / 274.45)](https://sdbullion.com/gold-prices-2000)<br>[goldprice.com yearly table (2000 close 274.45)](https://goldprice.com/gold-price-history) |
| 2010 | 2010-12-30 | $1,405.50 | × 26.7523 | $37,600.32 | أكثر من 37 ألفًا | [World Gold Council press release: US$1,405.50/oz end-Dec on London PM fix](https://www.gold.org/news-and-events/press-releases/gold-price-2010-driven-recovery-key-sectors-demand-and-continued)<br>[CoinNews 30 Dec 2010: PM fix $1,405.50](https://www.coinnews.net/2010/12/30/gold-prices-settle-lower-silver-touches-30-year-high/) |
| 2020 | 2020-12-30 | $1,887.60 | × 26.7523 | $50,497.59 | أكثر من 50 ألفًا | [321gold London Fix 2020 (30 Dec PM 1887.60; 31 Dec no PM)](http://www.321gold.com/archives/fix2020.html)<br>[LBMA notice: no PM price 24 and 31 Dec 2020](https://www.lbma.org.uk/articles/2020-2021-lpmcl-closing-times-and-dates-when-prices-will-not-be-published)<br>[SimianX year-end LBMA PM table (2020: 1,887.60)](https://www.simianx.ai/stories/gold-price-by-year-every-year-1971-2026-table) |
| 2025 | 2025-12-30 | $4,367.80 | × 26.7523 | $116,848.58 | أكثر من 116 ألف | [SD Bullion daily fix table (30 Dec 2025: 4,389.45 AM / 4,367.80 PM)](https://sdbullion.com/gold-prices-2025)<br>[SimianX year-end LBMA PM table (2025: 4,367.80)](https://www.simianx.ai/stories/gold-price-by-year-every-year-1971-2026-table)<br>[World Gold Council Dec 2025 commentary: closed year at US$4,368 (rounded)](https://www.gold.org/goldhub/research/gold-market-commentary-december-2025)<br>[LBMA notice: no PM auction 24 or 31 Dec 2025](https://www.lbma.org.uk/articles/market-and-lbma-price-auction-closing-times-2025) |
| Today | 2026-12-11 | $3,730.76 (quotes $3,697.78–$3,731.42) | × 26.7523 | $99,806.31 (range $98,924–$99,824); 99.8x | نحو 100 ألف / نحو 100 ضعف | [BullionVault, 22:00 GMT 11 Dec 2026: $3,730.76](https://www.bullionvault.com/gold-price-chart.do)<br>[Bullion Price Check, 5:56pm ET 11 Dec 2026: $3,731.42](https://bullionpricecheck.com/spot/gold-price-per-ounce)<br>[CNBC Select, 9:00am ET 11 Dec 2026: $3,720.48](https://www.cnbc.com/select/the-price-of-gold-today-dec-11-2026/)<br>[Yahoo Finance 6:00am ET: $3,728.74 / Fortune: $3,722 / Forbes: $3,729.11](https://finance.yahoo.com/markets/commodities/articles/gold-price-today-gold-rises-110906513.html)<br>[USAGold daily report (low outlier): $3,697.78](https://www.usagold.com/daily-precious-metals-market-report-december-11-2026/) |

## Spoken claims check

| Claim | Claimed | Computed | Result |
|---|---|---|---|
| الأونصة بنحو 37 دولارًا | 37 | 37.38 | PASS |
| نحو 27 أونصة | 27 | 26.75 | PASS |
| أكثر من 15 ألف دولار (1980) | 15,000 | 15,777.15 | PASS |
| نحو 7,300 دولار (2000) | 7,300 | 7,342.16 | PASS |
| أكثر من 37 ألفًا (2010) | 37,000 | 37,600.32 | PASS |
| أكثر من 50 ألفًا (2020) | 50,000 | 50,497.59 | PASS |
| أكثر من 116 ألف دولار (2025) | 116,000 | 116,848.58 | PASS |
| نحو 100 ألف دولار (اليوم) | 100,000 | 99,806.31 | PASS |
| نحو 100 ضعف | 100 | 99.81 | PASS |
| تراجع 2026 (today below end-2025) | < $116,848.58 | 99,806.31 (-14.6%) | PASS |

**All claims hold: YES**

## On-screen counter landing values
- s1: $1,000
- s2: 1971 | $37/oz | ~27 oz
- s3: $15,000+
- s4: ~$7,300
- s5a: $37,000+
- s5b: $50,000+
- s6: $116,000+
- s7: ~$100,000
