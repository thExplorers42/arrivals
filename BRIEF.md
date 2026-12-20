# Idea brief: "Where's my part?" (supplier delivery chasing)
- **Folder:** apps/supplier-deliveries
- **Assigned Jira project keys:** SDL (plus SDL2 if you truly need a second project)
- **Name prefix** for agents/tools: your product name
- **Likely category:** Specialized Industries (manufacturing). Decide yourself.

## The pain (real, well evidenced)
Buyers and expediters in manufacturing spend their day chasing suppliers for delivery dates by email, phone and text, then re-planning production by hand.
- "Worst part of buying are the emails. I get about 100 emails a day." (r/supplychain)
- "When you get an email that says, 'hey, where is my stuff'…" (r/procurement, 5,000-employee company)
- "We spent half my salary in expedite fees in the shortest month of the year." (r/procurement)
- Buyers text suppliers because it "yields the fastest response".
- Customers "move dates in or out constantly".

Evidence files:
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/deep/voices/threads.csv (grep SUPPLIER_COMMUNICATION_STATUS, SCHEDULE_CHAOS_EXPEDITING)
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/deep/SYNTHESIS.md
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/deep/landscape/00_SUMMARY.md
- Reviewers of quality/ERP tools say supplier modules are weak.
- Rivian runs purchasing review in JSM + Assets (precedent).

## Pitch line (video only)
"Parcel tracking for orders that have no tracking number."

## Starting direction (improve on it; don't treat it as a spec)
**Reimagined:** the buyer stops chasing. The agent chases, and the buyer decides.
1. **One tracked item per open order line.** It holds supplier, PO, part, qty, due date, the supplier's committed date, an expected date, and links to the jobs and customer orders that depend on it.
2. **Suppliers just reply to email.** They need no login, using JSM's email channel and customer notifications. Verify how JSM email intake and notifications really behave on the demo site.
3. **The app reads each reply** (Forge LLM / Rovo):
   - It extracts the new date(s) and quantities, including split shipments, and quotes the sentence used.
   - It updates fields, and a human can edit or undo the change.
4. **Expected date adjusted by the supplier's history.** For example: "Supplier usually delivers N days after their promise". Compute it from real delivery history. Be honest about what the data supports.
5. **Chase ahead of time.** Remind only the lines likely to slip, before they are late.
6. **Show the knock-on effect.** A slip shows which job/customer order breaks. Optionally, draft a heads-up to that customer. The "where's my order" side is a possible second act; only include it if it stays simple.
7. **The buyer's view is a normal JSM queue:** "At risk – needs decision". It is not a new dashboard.
8. **Rovo agent and MCP tools** answer questions such as "What's late for next week's builds?" and "What did Supplier X promise?".

## Real data leads
- **BPI Challenge 2019** (4TU, CC BY 4.0): a real purchase-to-pay event log from a multinational coatings company. It has 1.6M events, 76,349 POs, 251,734 items and a 728 MB XES file.
  - Activities include creating PO items, goods receipt and changes.
  - Check whether it has promised dates. If not, derive real per-vendor lead times and variability from order → goods-receipt timing, and be honest about it.
  - It is too big to parse lazily on this Mac: stream it, or use burst/Prajna.
- See /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/deep/data/INDEX.md and /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/deep/data/erp/ for what was already found.
- **Supplier email text** will have to be written (synthetic). Make it realistic (terse, partial, mixed language, forwarded chains), label it as synthetic, and ground its style in real forum descriptions.

## Award fit to evaluate
- **Category:** manufacturing.
- **Bonus candidates:** Best Agents (Rovo agent + reusable actions), MCP (planner's own agent asks), or Teamwork Graph (only if genuinely natural). Choose deliberately.

## Watch out
- Don't build an ERP. Jira holds the follow-ups, not the purchasing system of record. Have a crisp answer to a judge asking "why Jira, not the ERP?"
- Another thread is building "supplier-quality": suppliers answer defect claims and corrective-action requests by email.
  - Stay clearly distinct: you are about delivery timing; they are about quality.
  - Don't share projects.
