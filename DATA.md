# DATA.md: what is real, what is synthetic, and why

Rule: every number in the product, README or video is either measured from a dataset below or cited from `research/`. Anything synthetic is labelled as sample data, in the product and in this file.

## 1. Used: BPI Challenge 2019 (real purchasing log)

| | |
|---|---|
| Source | van Dongen, B. (2019) *BPI Challenge 2019*, 4TU.ResearchData. https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1 |
| Licence | **CC BY 4.0** (stated on the 4TU dataset page, read 2026-12-21) |
| What it is | The purchase-to-pay event log of "a large multinational company operating from The Netherlands in the area of coatings and paints", 60 subsidiaries. 76,349 POs, 251,734 PO items, 1,595,923 events, 42 activities. Vendor and company names are anonymised consistently. |
| File | `BPI_Challenge_2019.xes`, 728,558,522 bytes, MD5 `4eb909242351193a61e1c15b9c3cc814` (checked: OK) |
| Processing | Streamed on a temporary Azure VM (`data/scripts/bpi2019_job.sh` + `bpi2019_summarise.py`, 4 minutes, ₹0.12) into one row per PO item: vendor, spend area, item category, creation time, every goods-receipt time, order-confirmation and change counts (`data/bpi2019/burst-out/items.csv.gz`). Analysis scripts are inline in the commit history and reproduced in `data/scripts/`. |
| What it does NOT contain | Promised or requested delivery dates. It records *that* an order confirmation arrived ("Receive Order Confirmation", 32,065 events), not *what date* it promised. |

**Filter for "physical goods":** Standard PO, item type Standard, goods receipt required, spend areas Packaging, Additives, Latex & Monomers, Solvents, Pigments & Colorants, Specialty Resins, Titanium Dioxides, created in 2018 with at least one goods receipt and a 0–365 day lead time: **120,128 PO items** from 214 vendors with at least 40 receipts each (`data/bpi2019/goods_2018_leadtimes.csv.gz`, `vendor_leadtime_stats.csv`).

**Measured facts we use** (order item created → first goods receipt):
- Lead time across all physical goods: p10 4.2 days, **median 14.2**, p80 24.0, p90 33.8.
- By material: labels median 13.9 (p80 18.3); metal containers and lids median 18.0 (p80 32.3); plastic containers and lids median 10.6 (p80 27.0); paperboard median 27.8 (p80 47.7); colorants median 23.0 (p80 39.9).
- **Supplier spread differs hugely.** The p80 − p20 lead-time window per vendor runs from 0.5 days to 52.9 days (median 12.9). Example: label vendor_0103 has p20 3.9 and p80 7.3; can vendor_0165 has p20 22.0 and p80 45.1.
- **Only 24.1% of these order lines ever had an order confirmation recorded.** It is vendor-specific: vendor_0103 92.1%, vendor_0104 90.4%, and many large vendors 0%.
- **3.2%** were received in more than one goods receipt (split deliveries), up to 8.7% for one can maker. **7.7%** had a quantity change and 4.3% a price change.
- **POs are small:** 67.8% have one line, the 80th percentile has 3 lines, and packaging POs have a median of 2 lines. This is why Arrivals tracks one request per PO with its lines inside (DECISIONS.md).

**How the product uses it.** The demo company is a paint plant, which is the same industry as the log. Each demo supplier is backed by one real BPI vendor in the matching material category. Arrivals imports that vendor's real 2018 receipt history: order date and receipt date, shifted by a whole number of weeks into 2026 so weekdays stay true. This history drives the "expected arrival" estimate for lines the supplier has not confirmed. Supplier names are fictional; the history and its spread are real. The mapping is in `data/demo/suppliers.json`, written by the seed script.

## 2. Evaluated, not used in the product

| Dataset | Why not |
|---|---|
| **USAID SCMS Delivery History** (10,324 health-commodity shipment lines, 2006–2015, with "Scheduled Delivery Date" and "Delivered to Client Date") | Licence metadata conflicts: the rights text says "USAID posts the data with a CC-BY license", but the licence field is **CC BY-ND 4.0** ([AmeriGEOSS mirror](https://data.amerigeoss.org/dataset/supply-chain-shipment-pricing-data); the data.gov page is gone). Domain is health commodities, not manufacturing. And **61.3% of lines record delivery on exactly the scheduled day**, which suggests the schedule field holds the latest schedule rather than the original promise. That is the same overwrite problem buyers describe (USER.md §3), and the reason Arrivals keeps every promise. We cite only that aggregate observation; no rows are redistributed. |
| Zenodo "Procure-To-Payment (P2P) OCEL 2.0" (CC BY 4.0) | Simulated ("This simulation extensively uses genuine SAP transactions"). |
| Kaggle procurement / supplier-performance datasets | Synthetic or undocumented provenance. |
| DataCo Smart Supply Chain | Realism unclear. It covers outbound customer shipments, not supplier POs. |
| Olist e-commerce (estimated vs delivered dates) | CC BY-NC-SA, consumer parcels. |
| City open-data PO datasets (Socrata catalogue search) | No promised or received dates at line level. |

**Finding:** we found no public dataset that records supplier delivery promises against actual receipts. Such data is commercially sensitive, and per the buyers above, often overwritten even inside the company. Arrivals creates exactly this record as a by-product of its work.

## 3. Synthetic, and labelled as such

| Item | How it is made | Grounding |
|---|---|---|
| Supplier company and contact names | Invented; checked to avoid obvious real-company names | — |
| Open PO lines in the demo (materials, quantities, need dates) | Material categories and lead times from the BPI vendor behind each supplier. Descriptions are typical paint-plant materials (5 L tins, lids, labels, binders, extenders, colorants). | BPI spend areas |
| **Supplier reply emails** | Written by us in the styles practitioners describe: terse ("ships Fri"), ship-date-not-dock-date, partial and split shipments, "waiting on material", no date, forwarded chains, repeated slips, a non-English reply | USER.md §3 quotes, with URLs |
| Past promises for the demo suppliers (promise vs receipt) | Sample values, because no public data exists (§2). In real use Arrivals learns this from its own records: every promise it captures, then the receipt date. | — |
| Production orders that need the parts | Sample filling orders | — |

In the product, every demo request carries a "Sample data" label in its description, and the setup page says which parts are real (BPI receipt history) and which are sample.

## 4. Demo email

Per the shared brief and the coordinator's ruling, demo supplier contacts are JSM customers whose addresses are plus-addressed variants of the site owner's email. JSM emails them as it would any customer. No third-party sender or throwaway mailbox is used. For the video, a human replies from that mailbox (BLOCKERS.md). For automated tests, supplier replies enter as they often do in real life: a reply received by phone, text or direct email is added to the request by the buyer ("Add a reply received elsewhere"), and Arrivals treats it exactly like an emailed reply.
