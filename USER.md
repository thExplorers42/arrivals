# USER.md: the person who chases suppliers for delivery dates

Evidence: `research/user-research.md` (15 job postings, about 60 practitioner sources, every quote verbatim with its URL) and `research/market.md` (competitors, Marketplace, Codegeist entries). Quotes below are copied from those files; follow the links for context.

## 1. Who exactly

**Buyer / Buyer-Planner / Purchasing Expeditor** at a mid-size manufacturer (about 50–2,000 people). Usually one of a handful of buyers. Each owns a few hundred open purchase-order lines with dozens of suppliers. One buyer describes a portal covering "more than 60 suppliers across 1,200 part numbers" ([Reddit](https://www.reddit.com/comments/1c28yla/_/kz8pg35/)).

The job ads say the same thing in their own words:
- "Obtain supplier order acknowledgements and verify committed delivery dates against purchase order requirements." "Proactively follow up with suppliers to validate delivery commitments using our open PO report" ([Nordstrong Equipment, Purchasing Expeditor, 51–200 staff](https://ca.linkedin.com/jobs/view/purchasing-expeditor-at-nordstrong-equipment-limited-4499637156)).
- "Obtain and document original supplier promise dates, monitor delivery commitments, and proactively identify potential schedule risks" ([Quantum Space, Buyer](https://job-boards.greenhouse.io/quantumspacellc/jobs/4483032009)).
- "Run a defined open-order cadence covering past due, unacknowledged, shortage, and promise-date exceptions" ([Enpro, OSP Buyer/Planner](https://careers.enpro.com/zh/jobs/osp-buyer-planner-boise-idaho-united-states), snippet).
- "Maintain the purchase order log with updated promise dates, follow-up on deliveries, expedite where required" ([Holland Applied Technologies, 51–200 staff](https://hollandappliedtechnologies.applytojob.com/apply/N7nXS0dKCg/Operations-Buyer)).

**Tools they actually use:** an ERP (Epicor, JobBOSS, SAP, NetSuite, Infor, Costpoint, Great Plains), Excel, Outlook, phone and text. Not a supplier portal in most of the evidence. Jira appears in one buyer posting, as a plus ([AVT Simulation](https://avtsimulation.applytojob.com/apply/Vl0Y3aVVXO/MPP-Buyer)).

**Around them:** planners and production supervisors who need the parts, sales and customer service who promised the customer a date, and the suppliers' inside-sales people who answer (or don't).

## 2. Their day today, step by step

1. **Build the list.** Export the open-PO report from the ERP. "I have all of our open PO's exporting to an MS Excel spreadsheet every day." ([purchasing lead, Infor FACTS](https://www.reddit.com/comments/wpw4sm/))
2. **Ask each supplier.** For new orders, chase the order acknowledgement; for confirmed ones, check again before the date. "It's standard practice at my company to reach out suppliers 2 week ahead of delivery date to make sure it's still on track." ([buyer](https://www.reddit.com/comments/1re436e/_/o7a6dw0/)). Mostly email, some phone and text; "I always follow up with a recap email afterwards too." ([buyer](https://www.reddit.com/comments/1ahjf6w/_/kor4d8i/))
3. **Read the replies and re-type the dates.** Into the ERP's promise date and the personal spreadsheet. "The rest of the day is spent answering emails, logging tracking information, and disputing pricing with vendors." ([purchasing associate, SAP](https://www.reddit.com/comments/1d7ibm0/_/l74w8ia/))
4. **Answer everyone who asks.** "100 emails a day, you're the first contact for pretty much everyone." ([buyer/planner](https://www.reddit.com/comments/1d7ibm0/_/l70na05/)). Planners ask weeks ahead: "I look 6 weeks out and ask buyers for updates." ([planner/scheduler](https://www.reddit.com/comments/1re436e/_/oac8rwz/)); "I'm always chasing buyers for updates." ([aerospace planner](https://www.reddit.com/comments/1re436e/_/o7ehmcp/))
5. **Expedite when it is already too late.** Premium freight, overtime, rescheduled jobs. One lead added two expediters because five buyers were "spending more time reacting to eta requests and managing freight" than buying ([purchasing lead](https://www.reddit.com/comments/wpw4sm/)).

## 3. Where exactly it hurts

| Pain | Evidence |
|---|---|
| **The chasing is endless and manual.** | "Worst part of buying are the emails. I get about 100 emails a day." ([r/supplychain](https://www.reddit.com/comments/1d7ibm0)). A named industrial distributor estimated **80+ team hours a week** on status inquiries and expediting ([PSS Industrial Group, in a Leverage interview: vendor-hosted](https://tryleverage.ai/blog/podcast/transcript/e2/melanie-baker-pss-industrial-group)). |
| **A promise is not a fact, and it ages.** | "PO goes out, supplier confirms, then the ship date moves. Then moves again." ([mid-size manufacturer buyer](https://www.reddit.com/comments/1re436e/)). "Every 2-4 weeks I get an update pushing the expected ship date back another 2-4 weeks." ([PLC buyer](https://www.reddit.com/comments/x9cmc6/)) |
| **"Yes" can mean ship, not arrive.** | "The vendor interprets that date as their ship by date." ([Epicor user](https://www.epiusers.help/t/vendors-ship-date-vs-po-due-date/112464)) |
| **Updating the date erases the evidence.** | "You cannot measure supplier lead times since every PO is now arriving "on time" because we're forced to update the due date." ([Epicor user](https://www.epiusers.help/t/po-dates-due-date-promise-date/126544/5)) |
| **One order, several arrivals.** | Split shipments turned "12–20 open orders" into "60–70 active tracker rows" ([purchasing/logistics](https://www.reddit.com/comments/1bdz91n/)). |
| **The buyer is the human router.** | Planners, sales and customer service pull status from the buyer ([production planner](https://www.reddit.com/comments/1ibs76j/): "constant status requests" across email, Teams and in person). |
| **Rolling small slips hide a big one.** | "If I knew it would be 8 months to get a part instead of 3 weeks, I could have planned accordingly." ([PLC buyer](https://www.reddit.com/comments/x9cmc6/)) |
| **Suppliers won't learn another portal.** | A supplier reports "several hundred customer portals in use" ([Klüber Lubrication on SupplyOn: vendor blog](https://www.supplyon.com/en/blog/customer-portal-management/)). "getting people to use another portal is challenging" ([SourceDay review, Capterra](https://www.capterra.com/p/187682/SourceDay/reviews/)). |
| **Expedite costs are real.** | "We spent half my salary in expedite fees in the shortest month of the year." ([r/procurement](https://www.reddit.com/comments/1bnvdt5)) |

**Measured in real data** (`DATA.md`): in a real purchasing log from a paint and coatings manufacturer (BPI Challenge 2019, CC BY 4.0), only **24.1%** of 120,128 goods order lines from 2018 ever had a supplier order confirmation recorded. Order-to-receipt times vary widely: the median is 14.2 days and 80% arrive within 24 days. Some suppliers are tight, with half a day between their 20th and 80th percentile, while others spread over 3 weeks or more.

## 4. What they would fight for

- **Being told only when it matters.** "I use this religiously, and I'm alerted any time a ship date is populated outside my delivery requirement." ([buyer, 60+ suppliers](https://www.reddit.com/comments/1c28yla/_/kz8pg35/))
- **Three dates, not one.** "It almost seems like there ought to be three dates:" ending with "The date we actually expect to unload on our dock." ([Epicor user](https://www.epiusers.help/t/vendors-ship-date-vs-po-due-date/112464/8))
- **Line-level ETA.** "I like the idea of line level ETA" ([purchasing/logistics](https://www.reddit.com/comments/1bdz91n/_/kusgzs7/)). Their spreadsheet columns: "PO#, status, link to Teams thread for updates, ETA, last follow-up date".
- **A tool that is not a new ERP.** "I'm looking for an ERP independent tool." ([purchasing lead](https://www.reddit.com/comments/wpw4sm/_/ikj7sv9/))
- **Written commitments.** "we started requiring written acknowledgement with firm ship dates before MRP considers it real." ([buyer](https://www.reddit.com/comments/1re436e/_/o7bw5jw/))
- **Not duplicating each other's chasing.** The same lead wants expediters to "track outbound eta requests and not duplicate their efforts" ([purchasing lead](https://www.reddit.com/comments/wpw4sm/)).

## 5. What would make them say "finally"

> "I came in, and the only POs on my list were the three that will actually hurt a job. Everything else had been asked, answered and written down, in the supplier's own words, before I got here. And Raj from planning didn't ask me anything, because he could see it himself."

## 6. Design consequences (each one removes a step from the day above)

| Today's step | With Arrivals |
|---|---|
| 1. Export the open-PO report and work down it | The same export goes into Arrivals. It creates or updates one request per PO and closes what has been received. No new data entry. |
| 2. Email each supplier, then nudge | Arrivals asks for the acknowledgement and re-checks confirmed dates **ahead of time, earlier for suppliers whose promises slip**. It writes one plain email per PO through JSM, so suppliers simply reply. No portal and no login. |
| 3. Read replies and re-type dates | Arrivals reads each reply. It records the date the supplier gave, whether it is a ship date or a dock date, quantities and splits, with the **exact sentence quoted**. It keeps every earlier promise. Each change is editable and undoable. |
| 4. Answer "where is my stuff?" | The request is the shared record: planners search it, see it on the job it blocks, or ask the Rovo agent (or their own AI through MCP). |
| 5. Discover slips too late | Every line shows **Needed / Promised / Expected**. Expected is the promise adjusted by that supplier's record of keeping promises. Arrivals hands a PO to the buyer (assigns it) only when Expected falls after Needed, the supplier goes quiet, or the reply is unclear. |

**The buyer stays in control.** They can take over any PO at any moment by replying to the supplier themselves; Arrivals notices and steps back until it is handed back. Nothing consequential (an expedite request, accepting a late date) is sent without the buyer's click.

**What we deliberately don't do:** replace the ERP (it stays the system of record for the PO and the receipt), build a supplier portal, or auto-negotiate.
