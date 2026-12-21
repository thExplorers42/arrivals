# Arrivals supplier replies

All 48 cases are fictional sample data for a paint plant. The `lines` column counts all open PO lines, including any the reply omits.

Each case has one primary style. The terse ex-works reply (c07) also tests brevity, and the German KW 3 reply (c27) also tests a working-week window.

| id | style | lines | needsHuman | noNewInfo | One-line label rationale |
| --- | --- | ---: | --- | --- | --- |
| c01 | terse | 1 | false | false | Fri is the dispatch day for all 4,000 tins. |
| c02 | terse | 1 | false | false | ETA means arrival, and the next 12th falls in January. |
| c03 | terse | 1 | false | false | “With you” places the rolls at the plant on Thursday. |
| c04 | as_requested | 1 | false | false | The requested date is the dock date for the full load. |
| c05 | as_requested | 2 | false | false | Each pail size keeps its own requested arrival date. |
| c06 | as_requested | 3 | false | false | The confirmation covers the 5 L tins and lids only. Line 10 stays open without an update. |
| c07 | ship_vs_dock | 1 | false | false | Ex works gives the ship date even though it matches the requested dock date. |
| c08 | ship_vs_dock | 1 | false | false | The supplier confirms dispatch on the 15th and gives no arrival estimate. |
| c09 | ship_vs_dock | 1 | false | false | The goods-in slot is an arrival on Tuesday. |
| c10 | ship_vs_dock | 1 | false | false | The carrier can collect tomorrow. The 80 bags cover all 2,000 kg. |
| c11 | split | 1 | false | false | After 2,000 tins ship on Friday, the other 2,000 ship in the following working week. |
| c12 | split | 1 | false | false | Six IBCs deliver 6,000 kg on the first trip, leaving 4,000 kg for the second. |
| c13 | split | 1 | false | false | Nine rolls have a dispatch date and six are explicitly undated. |
| c14 | split | 1 | false | false | At 25 kg per drum the three drops account for 200, 200 and 100 kg. |
| c15 | no_date | 1 | false | false | The material shortage leaves the lids without a ship date. |
| c16 | no_date | 1 | false | false | The missing lorry booking is a delivery update even though the date is pending. |
| c17 | no_date | 1 | false | false | The production issue prevents a commitment for the pails. |
| c18 | window | 1 | false | false | The delivery window spans the working week beginning 18 January. |
| c19 | window | 1 | false | false | Early February gives a collection window from the first through the tenth. |
| c20 | window | 1 | false | false | Dispatch moves to the last five working days of January. The slip alone needs no buyer decision. |
| c21 | forwarded_chain | 1 | false | false | The new slot replaces the quoted 15 January booking. |
| c22 | forwarded_chain | 1 | false | false | Tomorrow is relative to the latest reply. The old dock estimate belongs to the forwarded email. |
| c23 | forwarded_chain | 1 | false | false | The newest reply withdraws the earlier dispatch estimates and gives no replacement. |
| c24 | revised_date | 1 | false | false | The 20th is the revised arrival date. A delay alone requires no answer. |
| c25 | revised_date | 1 | false | false | Only the latest dispatch date survives the two postponements. |
| c26 | revised_date | 1 | false | false | The corrected collection date is the next 3rd, in February. |
| c27 | non_english | 1 | false | false | The supplier confirms delivery to the plant during ISO week 3 and leaves the exact day open. |
| c28 | non_english | 1 | false | false | “Bei uns raus” means the tins leave the supplier on 3 February. |
| c29 | non_english | 1 | false | false | The buyer’s carrier can collect on 3 February under the Spanish date convention. |
| c30 | non_english | 1 | false | false | “Bij jullie afgeleverd” confirms delivery to the plant on 9 February. |
| c31 | shipped_tracking | 1 | false | false | Yesterday means the preceding calendar day, including a weekend. The AWB keeps its hyphen. |
| c32 | shipped_tracking | 1 | false | false | The supplier confirms departure and supplies tracking without a ship date. |
| c33 | shipped_tracking | 1 | false | false | The supplier gives a completed ship date for the full 6,000 kg and no tracking number. |
| c34 | change_or_question | 1 | true | false | Keep the arrival date and ask the buyer to decide on the substitute. |
| c35 | change_or_question | 1 | true | false | The pack size changes even though the ship date and total weight are clear. |
| c36 | change_or_question | 1 | true | false | The buyer must address the price increase. The terms date has no bearing on the booking. |
| c37 | change_or_question | 1 | true | false | The MOQ question needs a decision and gives no date or accepted quantity change. |
| c38 | cannot_supply | 1 | true | false | The cancellation covers the only line and requires buyer action without a new date. |
| c39 | multi_line | 3 | false | false | The supplier names products in line order 20, 10, 30. Only the 5 L tins have a ship date. |
| c40 | multi_line | 3 | false | false | Red has no date, titanium dioxide has a collection date and blue is unmentioned. |
| c41 | multi_line | 2 | false | false | Next Friday is the first Friday after today. The talc arrives separately on 10 February. |
| c42 | numeric_dates | 1 | false | false | US month/day notation gives 9 January for the weekend booking. |
| c43 | numeric_dates | 1 | false | false | British day/month notation gives 9 January for the extra dispatch run. |
| c44 | no_new_info | 1 | false | true | The return date concerns the sender’s absence and says nothing about delivery. |
| c45 | no_new_info | 1 | false | true | The acknowledgement gives no line status or delivery information. |
| c46 | no_new_info | 2 | false | true | The signature contains contact details only. |
| c47 | ambiguous | 2 | true | false | Either size could be the dated one. Leave both lines out until the buyer clarifies the mapping. |
| c48 | ambiguous | 2 | true | false | Keep the firm lid delivery and flag the conflicting tin dates. They do not describe a range. |
