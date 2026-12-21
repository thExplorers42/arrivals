"""Reproduce every BPI 2019 number quoted in DATA.md.

Input:  data/bpi2019/burst-out/items.csv.gz  (one row per PO item, from bpi2019_summarise.py)
Output: data/bpi2019/goods_2018_leadtimes.csv.gz, data/bpi2019/vendor_leadtime_stats.csv
        and the statistics printed to stdout.

Run (light, about 20 s):
    cd data/bpi2019 && uv run --quiet --with pandas python -I ../scripts/bpi2019_analyse.py
"""
import pandas as pd

GOODS_AREAS = ['Packaging', 'Additives', 'Latex & Monomers', 'Solvents',
               'Pigments & Colorants', 'Specialty Resins', 'Titanium Dioxides']

df = pd.read_csv('burst-out/items.csv.gz', dtype=str)
for c in ['n_gr', 'n_order_conf', 'n_change_qty', 'n_change_price', 'n_delete', 'n_cancel_gr', 'n_ses']:
    df[c] = df[c].astype(int)


def ts(s):
    return pd.to_datetime(s.str.slice(0, 19), errors='coerce', format='%Y-%m-%dT%H:%M:%S')


df['created'] = ts(df['created_ts'].fillna(''))
df['gr1'] = ts(df['gr_first_ts'].fillna(''))

# "Physical goods": standard POs for standard items that need a goods receipt, in material spend areas.
goods = df[(df.doc_type == 'Standard PO') & (df.item_type == 'Standard') & (df.goods_receipt == 'true')
           & (df.spend_area.isin(GOODS_AREAS))]
g = goods[(goods.created.dt.year == 2018) & (goods.n_gr > 0)].copy()
g['lead'] = (g.gr1 - g.created).dt.total_seconds() / 86400
g = g[(g.lead >= 0) & (g.lead < 365)]


def q(s):
    return (f"n={len(s):6d} p10={s.quantile(.1):5.1f} p50={s.median():5.1f} "
            f"p80={s.quantile(.8):5.1f} p90={s.quantile(.9):5.1f}")


print('ALL lead days (PO item created -> first goods receipt):', q(g.lead))
for a, s in g.groupby('sub_spend_area')['lead']:
    if len(s) >= 800:
        print(f'  {a[:34]:34s}', q(s))

print('\nsplit receipts (>1 goods receipt):', f"{100 * (g.n_gr > 1).mean():.1f}%")
for a, s in g.groupby('sub_spend_area')['n_gr']:
    if len(s) >= 800:
        print(f'  {a[:34]:34s} {100 * (s > 1).mean():5.1f}%')

print('\norder confirmation recorded:', f"{100 * (g.n_order_conf > 0).mean():.1f}%")
for a, s in g.groupby('sub_spend_area')['n_order_conf']:
    if len(s) >= 800:
        print(f'  {a[:34]:34s} {100 * (s > 0).mean():5.1f}%')
print('qty changed:', f"{100 * (g.n_change_qty > 0).mean():.1f}%",
      'price changed:', f"{100 * (g.n_change_price > 0).mean():.1f}%",
      'deleted:', f"{100 * (g.n_delete > 0).mean():.2f}%")

v = g.groupby('vendor')['lead'].agg(n='count', p20=lambda s: s.quantile(.2), p50='median',
                                    p80=lambda s: s.quantile(.8))
v['spread'] = v.p80 - v.p20
v = v[v.n >= 40].sort_values('n', ascending=False)
print('\nvendors with >=40 receipted items:', len(v))
print(v.head(20).round(1).to_string())
print('spread p80-p20 across vendors:', v.spread.describe().round(1).to_dict())

# Lines per PO (why Arrivals tracks one request per PO).
po = g.case.str.split('_').str[0]
per = g.groupby(po).size()
print('\nPOs', len(per), '| items per PO: p50', per.median(), 'p80', per.quantile(.8),
      'p95', per.quantile(.95), '| share single-line', round(100 * (per == 1).mean(), 1))

# Demo supplier profiles (vendors with >= 150 receipted items, by main material).
main = g.groupby('vendor').sub_spend_area.agg(lambda s: s.value_counts().index[0])
st = g.groupby('vendor')['lead'].agg(n='count', p20=lambda s: s.quantile(.2), p50='median',
                                     p80=lambda s: s.quantile(.8), p90=lambda s: s.quantile(.9))
st['area'] = main
st['conf%'] = g.groupby('vendor').n_order_conf.apply(lambda s: 100 * (s > 0).mean())
st['split%'] = g.groupby('vendor').n_gr.apply(lambda s: 100 * (s > 1).mean())
print('\nDemo-backing vendors:')
print(st.loc[['vendor_0165', 'vendor_0103', 'vendor_0160', 'vendor_0149', 'vendor_0164', 'vendor_0143']]
      .round(1).to_string())

g[['case', 'vendor', 'spend_area', 'sub_spend_area', 'created_ts', 'gr_first_ts', 'n_gr', 'n_order_conf',
   'n_change_qty', 'lead']].to_csv('goods_2018_leadtimes.csv.gz', index=False, compression='gzip')
v.round(2).to_csv('vendor_leadtime_stats.csv')
