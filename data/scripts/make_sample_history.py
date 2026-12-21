"""Writes app/src/sample-history.json: for each demo supplier, the real BPI 2019 receipt history of the
vendor behind it (the last 200 PO items created in 2018 with a goods receipt: order date, first receipt date).
Run: cd data/bpi2019 && uv run --quiet --with pandas python -I ../scripts/make_sample_history.py
"""
import json
import pandas as pd

VENDORS = {  # demo supplier key -> real (anonymised) BPI vendor, chosen by material category (DATA.md)
    'hollis': 'vendor_0165',     # Metal Containers & Lids < 30L
    'northgate': 'vendor_0103',  # Labels
    'pacific': 'vendor_0160',    # Plastic Containers & Lids < 30L
    'brenner': 'vendor_0149',    # Extenders
    'valmont': 'vendor_0164',    # Styrene Acrylics
    'iris': 'vendor_0143',       # Colorants
}
g = pd.read_csv('goods_2018_leadtimes.csv.gz', dtype={'case': str})
g['order'] = g.created_ts.str.slice(0, 10)
g['receipt'] = g.gr_first_ts.str.slice(0, 10)
out = {'source': 'BPI Challenge 2019 (van Dongen, 4TU.ResearchData, CC BY 4.0), doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1',
       'note': 'Order and first goods-receipt dates of the last 200 2018 PO items per vendor. Arrivals shifts them by whole weeks at setup.',
       'suppliers': {}}
for key, vendor in VENDORS.items():
    v = g[g.vendor == vendor].sort_values('created_ts')
    last = v.tail(200)
    out['suppliers'][key] = {
        'bpiVendor': vendor,
        'category': v.sub_spend_area.mode().iat[0],
        'allItems2018': int(len(v)),
        'pairs': [[o, r] for o, r in zip(last.order, last.receipt)],
    }
    s = (pd.to_datetime(last.receipt) - pd.to_datetime(last.order)).dt.days.sort_values()
    print(key, vendor, len(v), 'last200 median', s.median(), 'p20', s.quantile(.2), 'p80', s.quantile(.8))
with open('../../app/src/sample-history.json', 'w') as f:
    json.dump(out, f, separators=(',', ':'))
