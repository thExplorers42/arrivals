"""Stream the BPI Challenge 2019 event log (4TU, CC BY 4.0) into one row per PO item.

Source: van Dongen, B. (2019) BPI Challenge 2019. 4TU.ResearchData.
https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1  (CC BY 4.0)

Usage: python bpi2019_summarise.py BPI_Challenge_2019.xes OUT_DIR
Writes OUT_DIR/items.csv.gz (one row per PO item = XES trace) and OUT_DIR/activities.csv.
Runs on a burst VM (the log is 728 MB); never on the laptop.
"""
import csv, gzip, sys, collections
from lxml import etree

src, out = sys.argv[1], sys.argv[2]
TRACE_KEYS = ['concept:name', 'Purchasing Document', 'Item', 'Vendor', 'Name', 'Company', 'Document Type',
              'Purch. Doc. Category name', 'Item Type', 'Item Category', 'Spend classification text',
              'Spend area text', 'Sub spend area text', 'Source', 'GR-Based Inv. Verif.', 'Goods Receipt']
COUNTED = {
    'Create Purchase Order Item': 'n_create', 'Record Goods Receipt': 'n_gr', 'Cancel Goods Receipt': 'n_cancel_gr',
    'Change Quantity': 'n_change_qty', 'Change Price': 'n_change_price', 'Change Delivery Indicator': 'n_change_deliv_ind',
    'Delete Purchase Order Item': 'n_delete', 'Record Invoice Receipt': 'n_ir', 'Record Service Entry Sheet': 'n_ses',
    'Vendor creates invoice': 'n_vendor_invoice', 'Clear Invoice': 'n_clear', 'Change Approval for Purchase Order': 'n_change_approval',
    'Receive Order Confirmation': 'n_order_conf',
}
cols = ['case', 'po', 'item', 'vendor_id', 'vendor', 'company', 'doc_type', 'doc_category', 'item_type', 'item_category',
        'spend_class', 'spend_area', 'sub_spend_area', 'source', 'gr_based_iv', 'goods_receipt',
        'created_ts', 'created_value_eur', 'gr_first_ts', 'gr_last_ts', 'gr_all_ts', 'ir_first_ts', 'n_events'] + sorted(set(COUNTED.values()))
acts = collections.Counter()
years = collections.Counter()
other_keys = collections.Counter()

with gzip.open(f'{out}/items.csv.gz', 'wt', newline='') as fh:
    w = csv.writer(fh)
    w.writerow(cols)
    n = 0
    for _, tr in etree.iterparse(src, events=('end',), tag='trace', huge_tree=True):
        attrs = {}
        for ch in tr:
            if ch.tag != 'event':
                attrs[ch.get('key')] = ch.get('value')
        row = dict.fromkeys(cols, '')
        for k, c in zip(TRACE_KEYS, ['case', 'po', 'item', 'vendor_id', 'vendor', 'company', 'doc_type', 'doc_category',
                                     'item_type', 'item_category', 'spend_class', 'spend_area', 'sub_spend_area', 'source',
                                     'gr_based_iv', 'goods_receipt']):
            row[c] = attrs.get(k, '')
        for k in attrs:
            if k not in TRACE_KEYS:
                other_keys['trace:' + k] += 1
        for c in COUNTED.values():
            row[c] = 0
        grs, irs, creates = [], [], []
        ne = 0
        for ev in tr.iter('event'):
            ne += 1
            e = {}
            for a in ev:
                e[a.get('key')] = a.get('value')
                if a.get('key') not in ('concept:name', 'time:timestamp', 'org:resource', 'User', 'Cumulative net worth (EUR)'):
                    other_keys['event:' + a.get('key')] += 1
            act, ts = e.get('concept:name', ''), e.get('time:timestamp', '')
            acts[act] += 1
            years[ts[:4]] += 1
            if act in COUNTED:
                row[COUNTED[act]] += 1
            if act == 'Create Purchase Order Item':
                creates.append((ts, e.get('Cumulative net worth (EUR)', '')))
            elif act == 'Record Goods Receipt':
                grs.append(ts)
            elif act == 'Record Invoice Receipt':
                irs.append(ts)
        creates.sort()
        grs.sort()
        irs.sort()
        if creates:
            row['created_ts'], row['created_value_eur'] = creates[0]
        if grs:
            row['gr_first_ts'], row['gr_last_ts'] = grs[0], grs[-1]
            row['gr_all_ts'] = '|'.join(grs[:60])
        if irs:
            row['ir_first_ts'] = irs[0]
        row['n_events'] = ne
        w.writerow([row[c] for c in cols])
        n += 1
        tr.clear()
        while tr.getprevious() is not None:
            del tr.getparent()[0]
        if n % 50000 == 0:
            print('traces', n, flush=True)

with open(f'{out}/activities.csv', 'w', newline='') as fh:
    w = csv.writer(fh)
    w.writerow(['activity', 'events'])
    for a, c in acts.most_common():
        w.writerow([a, c])
with open(f'{out}/years_and_keys.txt', 'w') as fh:
    fh.write('event timestamp years: ' + repr(sorted(years.items())) + '\n')
    fh.write('unexpected attribute keys: ' + repr(other_keys.most_common()) + '\n')
print('done traces', n, 'events', sum(acts.values()))
