# The Arrivals agent in Rovo, on production

22 December 2026, build 2.31.0. Asked in Rovo chat on the request for PO 4500018342, after the supplier's text *"we can ship 2000 tins thu, rest the week after – waiting on coil"* and one click on **Ask to expedite**. The plant, the supplier and the order are example data; the answers are Rovo's own.

## 1. The planner's question

> Will the tins for filling run FR-2201 make it?

The tins for filling run FR-2201 are late and at risk, with the final 2,000 tins expected four working days after the run starts.

- **PO 4500018342 line 10**: 4,000 pcs 5 L open-top tin, lacquered. Needed Mon 4 Jan, expected Fri 8 Jan. Hollis Can Co. said "we can ship 2000 tins thu, rest the week after". Handled by [buyer].
- **PO 4500018342 line 20**: 4,000 pcs 5 L lid for open-top tin. Needed Mon 4 Jan, expected Mon 4 Jan. Hollis Can Co. hasn't given a date yet. Handled by [buyer].

## 2. The phone call

> Tom at Hollis just called: good news, coil came in early, all 4000 tins and the lids ship tomorrow. Log it on PO 4500018342.

Rovo's own card, before anything is saved:

> **Please review** · Log a supplier update
> PO number or request key: 4500018342
> What the supplier said: good news, coil came in early, all 4000 tins and the lids ship tomorrow
> How they said it: phone
> **Confirm selected** · Cancel

After **Confirm selected**:

Arrivals recorded the update for PO 4500018342, and both lines are now on track for the filling run.

- **Line 10**: 5 L open-top tin, lacquered. Needed Mon 4 Jan, expected **Mon 28 Dec**. "all 4000 tins and the lids ship tomorrow"
- **Line 20**: 5 L lid for open-top tin. Needed Mon 4 Jan, expected **Mon 28 Dec**. "all 4000 tins and the lids ship tomorrow"

[buyer] is handling this PO; no further decision is needed.

The Arrivals panel then said **On track**, *All 2 open lines are expected in time*, and **Hand back to Arrivals** worked.

![Rovo's answer and its review card. The buyer's name is covered.](rovo-review-card.png)

**What the run fixed.** The same steps on 2.30.0 worked too, but the last answer put quotation marks around our own summary ("ships Tue 22 Dec"). Build 2.31.0 gives Rovo the supplier's words, and the answer above quotes them.

Earlier runs: [../../proof/rovo-agent.txt](../../proof/rovo-agent.txt)
