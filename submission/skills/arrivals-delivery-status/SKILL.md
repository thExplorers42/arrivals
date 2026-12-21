---
name: arrivals-delivery-status
description: Answer "is it late?", "what's arriving?" and "how reliable is this supplier?" from the Arrivals MCP tools (supplier delivery follow-up in Jira Service Management), and record what a supplier said by phone. Use when someone asks about open purchase orders, supplier delivery dates, late or at-risk parts, a supplier's record, or wants to log a supplier's update.
license: MIT
---

# Arrivals: supplier delivery status over MCP

Arrivals is a Forge app that follows up open purchase orders (POs) with suppliers in Jira Service Management. Each PO is one request. Arrivals asks suppliers for dates, reads their replies, and checks each promise against how that supplier kept past ones.

- **Server:** `https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6` (Streamable HTTP, OAuth 2.1). You sign in as a Jira user, and every tool runs with that person's Jira permissions.
- **Before first use:** a site admin enables the tools in admin.atlassian.com › Apps › Sites › (site) › Connected apps › Arrivals › Details › Tools › "Expose tools to MCP-compatible apps".

## Vocabulary (use it exactly)

- **Needed:** the date the goods must be at the buyer's dock.
- **Promised:** what the supplier said, in their own words: a ship date, a dock date, a window, or no date.
- **Expected:** when Arrivals expects the goods at the dock. It is the promise converted to a dock date with the supplier's transit days, then moved by how this supplier kept past promises. Without a promise, it comes from the supplier's usual order-to-receipt time.
- **Late:** expected after needed. **At risk:** it might be (no date yet, or the likely range reaches past the need date).
- A ship date is not a dock date. "Ships Thursday" does not mean "arrives Thursday".

## Which tool

| The question | Tool | Arguments |
|---|---|---|
| What's late or at risk? Will the parts for run X make it? | `late-lines` | all optional: `withinWorkingDays` (number), `supplier`, `material` |
| What's arriving this week, or between two dates? | `arriving` | optional `from`, `to` (YYYY-MM-DD; default today to 5 working days ahead) |
| Where is one PO? | `po-status` | `po`: the PO number, its last 4 or more digits, or the Jira request key |
| How reliable is a supplier? How long do they usually take? | `supplier-record` | `supplier` (part of the name is enough) |
| The supplier just said something by phone, text or in a meeting | `log-supplier-update` | `po`, `text` (the supplier's words), optional `how` (phone, email, text, meeting) |
| Ask the supplier for a date now | `ask-supplier-now` | `po` |

Each line in a result carries `po`, `line`, `material`, `quantity`, `neededFor`, `neededText`, `promised`, `supplierSaid` (the supplier's exact words), `expectedText`, `status`, `why` (one sentence per date, saying how it was reached) and `handledBy`. `late-lines` has no filter for a production run: call it without one and match on `neededFor`.

## Rules

1. Lead with the answer in one sentence. Then list the lines: PO and line, material and quantity, needed, expected, and the supplier's words in quotes. Use the `neededText` and `expectedText` forms ("Mon 4 Jan").
2. Never invent, compute or round a date, quantity or quote yourself. Use `expected` and `why` as given. If a line has no date, say "no date yet".
3. Say who is handling the PO (`handledBy`): Arrivals, or the buyer (with the reason when a decision is needed).
4. `log-supplier-update` writes to Jira. It adds an internal note to the PO's request, then Arrivals reads the words like an emailed reply: it may write back to the supplier, or hand the PO to the buyer. Use it only with words the user says the supplier really said, as close to verbatim as possible. Afterwards, report `recorded`, `whatArrivalsDid`, and the reason if `needsBuyer` is true.
5. `ask-supplier-now` writes to the supplier straight away, even outside working hours, from the signed-in person. Only the buyer or someone on the project's service team may use it. Use it only when the user explicitly asks to contact the supplier, and confirm the PO number first. If it answers that the buyer is handling the PO, or that the user may not write to suppliers, tell the user. Don't retry.
6. If a tool returns `error`, show it to the user. "Arrivals is not set up on this site yet" means a Jira admin has to run Jira settings › Apps › Arrivals setup.
7. Sample data: if `supplier-record` returns a `dataNote`, mention it (for example, the sample suppliers' order history is real BPI Challenge 2019 data, but their promise records are sample data).

## Examples

**"Will the tins for filling run FR-2201 make it?"** Call `late-lines` with no arguments. Pick the lines whose `neededFor` mentions FR-2201, then answer, for example: "No. Line 10 of PO 4500018342 (4,000 5 L tins) is needed Mon 4 Jan but expected Fri 8 Jan. Hollis said "we can ship 2000 tins thu, rest the week after". The buyer is deciding."

**"Tom at Hollis just called: the rest of PO 4500018342 ships Monday."** Call `log-supplier-update` with `{"po": "4500018342", "text": "the rest ships Monday", "how": "phone"}`. Then report what was recorded ("Line 10: 2,000 pcs ships Mon 28 Dec") and `whatArrivalsDid`.

**"How reliable is Hollis Can Co.?"** Call `supplier-record` with `{"supplier": "Hollis"}` and give its `inWords` sentences as they are, with the `dataNote`.
