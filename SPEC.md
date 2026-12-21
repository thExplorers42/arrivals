# SPEC.md: Arrivals

The build spec, written before the build. Names below were updated on 21 Dec 2026 to match the app. The final behaviour, with what was measured, is in README.md and submission/ARCHITECTURE.md; the decisions that changed the plan are in DECISIONS.md.

## Golden journey (what the video shows, and what a judge can repeat)
1. **Set up (once).** An admin opens *Arrivals setup* and clicks **Set up sample project**. Arrivals creates a JSM service project (external template), a "Delivery follow-up" request type, six suppliers (organizations + contacts), 14 open POs for a paint plant, and each supplier's **real** receipt history (BPI 2019). Real use: pick an existing service project and import the open-PO report instead.
2. **The buyer's morning.** Dana opens the **Arrivals** queue page. Every open line shows **Needed / Promised / Expected**. Three POs sit in her **Assigned to me** queue, each with one sentence saying why. Everything else is being handled.
3. **Arrivals asks.** For an unconfirmed PO, Arrivals sends one plain email through JSM: the lines, the needed dates, "just reply". It goes out as Dana, with a footer saying Arrivals sent it on her behalf.
4. **The supplier replies in their own words.** "we can ship 2000 tins fri, rest the week after – waiting on coil". JSM threads it onto the request. Within seconds the Arrivals panel shows:
   - line 10 split into 2,000 shipping Fri 9 Jan and 2,000 shipping the week of 18 Jan, quoted;
   - each converted to a dock date with the supplier's transit days;
   - **Expected** adjusted by this supplier's record ("their last 9 promises: 6 late, by 3 days at the median");
   - a short read-back to the supplier ("noted: …, reply if that's not right"), from Arrivals itself because it needs no answer; when it also asks about lines without a date, it goes out as Dana.
5. **Hand-off.** The second half is now expected after Thursday's filling run, so Arrivals assigns the PO to Dana with an internal note: what changed, the quote, the conflict. Her options: **Ask to expedite** (a draft she edits and sends), **Accept the new date**, or **I'll handle it**.
6. **Take over at any moment.** Dana phones the supplier and types the outcome into the thread herself. Arrivals sees a human reply and steps back ("You're handling this PO"). **Hand back** returns it.
7. **Nobody asks Dana.** Raj (planning) asks Rovo: "What's late for next week's filling?" The Arrivals agent answers with POs, dates and the supplier's own words. The same question works from Claude through MCP.

## Data model
- **One request per PO** (67.8% of real POs have one line; suppliers answer per PO). Reporter = the supplier contact (JSM customer); shared with the supplier's JSM organization. Summary: `PO 4500018342 · Hollis Can Co.` (stable, because it becomes the email subject).
- **Issue property `arrivals`** (indexed for JQL via `jira:entityProperty`): PO, supplier, order date, and the **lines** (material, description, qty, uom, needDate, neededFor). Each line holds:
  - `promises[]`, every promise ever given: date, kind ship|dock|ready, qty, verbatim quote, source comment, recorded-at, recorded-by;
  - `deliveries[]` (splits) and `received`;
  - `expected` {date, low, high, basis, explanation};
  - `risk` late|atRisk|onTrack|unknown and `state` awaitingAck|confirmed|received|cancelled.

  Also `summary` (worst line, need, expected, risk, daysLate), `agent` (mode auto|buyer, lastAsked, nextCheck, nudges, reason) and `log[]` (every change, with undo data). Indexed aliases: `arrivalsRisk`, `arrivalsNeed`, `arrivalsExpected`, `arrivalsLineNeed`, `arrivalsSupplier`, `arrivalsMode`, `arrivalsNeedsYou`, `arrivalsPO`.
- **KVS:** settings (project, service desk, request type, buyer, send-as, policy). Per supplier: transit days, contacts, BPI source vendor, and `history` (order→receipt pairs and promise→receipt pairs, capped at 200) with cached stats.

## Expected date (deterministic code, explainable in one sentence)
- **Unconfirmed:** order date + supplier's median order→receipt time; range p20–p80. Needs n ≥ 5, otherwise "no history yet".
- **Promised:** dock promise (ship date + transit days) + supplier's median slip vs their own promises (n ≥ 3; otherwise no adjustment, "still learning this supplier"). A line whose promise moved twice or more is marked "slipped N times".
- **Risk:** *late* if expected > needed; *at risk* if the high end of the range > needed, or unconfirmed with less than the supplier's p80 lead time left; else *on track*.
- **Learning:** marking a line received (panel, import, Rovo) adds promise→receipt and order→receipt pairs to that supplier's history.

## The agent loop (rules in code; runs hourly on weekdays from a scheduled trigger, also "Ask now")
| Situation | Action |
|---|---|
| New PO, not yet asked | Ask for dates (one email per PO) |
| Asked, no reply after 2 working days | Nudge; after 2 nudges, hand to buyer: "No reply from Hollis in 4 working days" |
| Confirmed | Re-check before the dock promise. 3 working days ahead for suppliers who keep promises, 7 for those who don't (median slip ≥ 2 days or kept rate < 60%). |
| Dock promise passed, not received | Ask "has it shipped? tracking?"; hand to buyer if the need date is within 3 working days |
| Reply with no usable date ("waiting on material") | One follow-up asking for the date; a second vague reply goes to the buyer |
| Reply that asks a question or proposes a change (partial, substitute) | Hand to buyer |
| Expected > needed | Hand to buyer with the reason |
| Buyer replied publicly or self-assigned | `mode = buyer`: Arrivals sends nothing until handed back |

Hand to buyer = assign to the buyer and add one internal note (reason + quote). Max one supplier email per PO per day. Every outgoing email is a fixed template filled by code. **No LLM-written text goes to a supplier.**

## Reading a reply (Forge LLM, one forced tool call)
- Input: the new supplier text (quoted earlier mail stripped), the PO lines, today's date, and the supplier's timezone-free date conventions (e.g. "1/19" with the supplier's locale).
- Output: `statements[]` of {line ref or "all", kind ship|dock|ready|unknown, ISO date or window, date phrase, qty, status (confirmed, delayed, partial, shipped, waiting_material, cannot_commit, question, other), reason, tracking, **verbatim quote**}, plus needsHuman + why, and language.
- Code checks:
  1. every quote appears verbatim in the text, or the statement is dropped;
  2. dates are plausible and match their phrase (weekday names agree);
  3. lines map unambiguously;
  4. quantities don't exceed the open quantity.

  If a check fails, Arrivals hands to the buyer rather than guessing.
- Model choice is decided by measurement (`eval/`, Haiku 5.5 vs Sonnet 5.5 on the labelled set). Token use is logged per call, with a rate limit per site.

## Screens (UI Kit, Atlassian components)
1. **Arrivals panel** (`jira:issueContext`, shown only on PO requests; collapsed lozenge via `dynamicProperties`: *On track*, *3 days late*, *Waiting for reply*, *Needs you*).
   - Top line: "Expected Fri 15 Jan · needed Thu 14 Jan".
   - Who's handling it, with the next check or **Hand back**.
   - One block per line: the three dates, the quote, Edit and Undo.
   - "Why expected": one sentence of evidence.
   - One primary action that fits the state (Ask now / Ask to expedite / Hand back), plus **Add supplier update** (phone, text, meeting or email) and **Mark received**.
2. **Arrivals** (`jiraServiceManagement:queuePage`): the live open-order list. Filters: *Needs you*, *At risk*, *All open*. Columns: PO, supplier, material, qty, needed, promised, expected, status; sorted by needed date. Plus **Update from open-PO report** (paste or upload CSV, preview the diff, apply).
3. **Arrivals setup** (`jira:adminPage`): sample project or existing project, buyer, send-as, policy, health checks, data sources (real vs sample).

## Atlassian pieces
- **JSM:** service project, request type, customers, organizations, email channel, customer notifications, the portal as-is, the Assigned to me queue.
- **Jira:** indexed issue property, comments + comment properties (marks Arrivals' own messages), assignment, transitions (Waiting for customer / Pending / Resolved when they exist), JQL.
- **Forge:** UI Kit, the comment trigger, an hourly scheduled trigger, async events, KVS, LLM, offline user impersonation, `rovo:agent` + 6 `action`s, `rovo:mcp`.

**Rovo / MCP actions:**
- `late-lines` (GET): late or at risk, by date window, supplier or material;
- `po-status` (GET);
- `supplier-record` (GET);
- `arriving` (GET): expected arrivals in a window;
- `log-supplier-update` (CREATE): "Hollis just called: the rest ships Monday";
- `ask-supplier-now` (TRIGGER).

## Not built (on purpose)
ERP integration (CSV in; the ERP stays the record of PO and receipt), price or quantity negotiation, invoice matching, quality (that is the sibling SCAR app), PDF acknowledgement parsing (Forge LLM is text-only), custom workflows or statuses, any supplier portal changes, auto-sent expedite requests, Teamwork Graph connector.
