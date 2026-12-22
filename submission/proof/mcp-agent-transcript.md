# A real agent uses Arrivals over MCP

One conversation, 22 December 2026, 01:02 UTC. **Claude Code 2.1.354** (Sonnet 5.6), run headless with the skill in [skills/arrivals/SKILL.md](../../skills/arrivals/SKILL.md), against the **production** install (2.29.0) through the Atlassian MCP server (`https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`).

Nothing is edited except the account name, shown as [buyer], and long results, cut where marked. Claude Code reached the server through a small local bridge that only adds the saved OAuth sign-in and passes `tools/list` and `tools/call` through unchanged. A second run, with Claude Code's own sign-in and no bridge, is [at the end](#again-with-claude-codes-own-sign-in). The orders and suppliers are example data.

## 1. The buyer

> Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?

**Calls `check-promise`**

```json
{"po": "4500018371", "promisedDate": "2026-12-29", "meaning": "arrives"}
```

**Calls `po-status`**

```json
{"po": "4500018371"}
```

Result:

```json
{
 "supplier": "Iris Colour",
 "po": "4500018371",
 "request": "SDL-197",
 "promised": "arrives Tue 29 Dec",
 "atDockIfKept": "2026-12-29",
 "atDockIfKeptText": "Tue 29 Dec",
 "expected": "2027-01-04",
 "expectedText": "Mon 4 Jan",
 "verdict": "plan for Mon 4 Jan, not Tue 29 Dec",
 "why": "Iris Colour said it arrives at your dock Tue 29 Dec. At the median their promises run 4 days late (4 of the last 6 were late), so expect Mon 4 Jan (the dock is closed Sat 2 Jan).",
 "promisesKept": "2 of 6",
 "needed": "2026-12-30",
 "neededText": "Wed 30 Dec",
 "inTime": "no",
 "workingDaysLate": 2,
 "recorded": false,
 "nextStep": "Nothing is recorded yet. Use log-supplier-update with the supplier's words; the buyer then decides whether to expedite."
}
```

Result:

```json
{
 "request": "SDL-197",
 "po": "4500018371",
 "supplier": "Iris Colour",
 "contact": "Pilar Ruiz",
 "ordered": "2026-11-25",
 "summary": "Line 10 expected Mon 4 Jan, needed Wed 30 Dec (2 working days late)",
 "lines": [
  {
   "request": "SDL-197",
   "po": "4500018371",
   "supplier": "Iris Colour",
   "line": "10",
   "material": "Blue colorant paste, 25 kg drums",
   "quantity": "200 kg",
   "neededFor": "Tinting stock",
   "needed": "2026-12-30",
   "neededText": "Wed 30 Dec",
   "promised": "At dock Tue 29 Dec",
   "supplierSaid": [
    "el azul llega"
   ],
   "expected": "2027-01-04",
   "expectedText": "Mon 4 Jan",
   "status": "late by 2 working days",
   "why": [
    "Iris Colour said it arrives at your dock Tue 29 Dec. At the median their promises run 4 days late (4 of the last 6 were late), so expect Mon 4 Jan (the dock is closed Sat 2 Jan)."
   ],
   "handledBy": "Arrivals"
  },
  {
   "request": "SDL-197",
   "po": "4500018371",
   "supplier": "Iris Colour",
   "line": "20",
   "material": "Red colorant paste, 25 kg drums",
   "quantity": "125 kg",
   "neededFor": "Tinting stock",
   "needed": "2026-12-30",
   "neededText": "Wed 30 Dec",
   "promised": "No date",
   "supplierSaid": [
    "el rojo todavía sin fecha"
   ],
   "expected": "2026-12-30",
   "expectedText": "Wed 30 Dec",
   "status": "atRisk",
   "why": [
    "No date from Iris Colour yet. They said \"el rojo todavía sin fecha\". Their orders usually arrive 35 days after ordering (most in 15–52 days, from the last 200), so expect about Wed 30 Dec."
   ],
   "handledBy": "Arrivals"
  },
  {
   "request": "SDL-197",
   "po": "4500018371",
   "supplier": "Iris Colour",
   "line": "30",
   "material": "Titanium dioxide, 25 kg bags",
   "quantity": "1,500 kg",
   "neededFor": "Batch B-4476",
   "needed": "2027-01-04",
   "neededText": "Mon 4 Jan",
   "promised": "Ready Wed 23 Dec",
… (cut)
```

**Claude answers:**

**No, don't plan on Tuesday 29 December. Plan for Monday 4 January.** That is 2 working days after you need the paste on Wednesday 30 December.

Iris Colour has kept 2 of their last 6 promises. 4 of those 6 were late, and at the median their promises run 4 days late. The dock is also closed on Saturday 2 January.

| PO 4500018371 | Material | Needed | Expected | Supplier's words |
|---|---|---|---|---|
| Line 10 | Blue colorant paste, 200 kg | Wed 30 Dec | **Mon 4 Jan (late)** | "el azul llega" |

I read "next Tuesday" as 29 December, arriving at your dock. That matches the date already on record. If they meant the day it ships, it would reach you later, so check that with them.

**Also on this PO:** the red colorant paste (line 20, 125 kg, also needed 30 December) has no date at all. They said "el rojo todavía sin fecha" ("the red still has no date"). It is marked at risk.

Arrivals is handling the PO, and I haven't recorded anything or contacted Iris Colour. If you like, I can ask them now to confirm the blue date and give one for the red. If 4 January is too late for tinting stock, it's worth raising with the buyer now.

## 2. The buyer

> Ask them for a date on the red paste now.

**Calls `ask-supplier-now`**

```json
{"po": "4500018371"}
```

Result:

```json
{
 "request": "SDL-197",
 "supplier": "Iris Colour",
 "contact": "Pilar Ruiz",
 "did": "Sent a reminder asking for the missing dates.",
 "messageSent": "Hi Pilar,\n\nA quick reminder about PO 4500018371. Could you confirm dates for:\n\n- Line 20: 125 kg Red colorant paste, 25 kg drums, needed by Wed 30 Dec\n\nA one-line reply is enough.\n\nThanks,\n[buyer]\n\nSent by Arrivals for [buyer]. Just reply to this email; [buyer] sees every reply.",
 "reason": "Asked now by [buyer] via an AI assistant",
 "from": "[buyer]"
}
```

**Claude answers:**

I asked Iris Colour for a date on the red paste. Pilar Ruiz was sent this reminder:

> Hi Pilar,
>
> A quick reminder about PO 4500018371. Could you confirm dates for:
>
> - Line 20: 125 kg Red colorant paste, 25 kg drums, needed by Wed 30 Dec
>
> A one-line reply is enough.
>
> Thanks,
> [buyer]
>
> Sent by Arrivals for [buyer]. Just reply to this email; [buyer] sees every reply.

It went out under the name [buyer], the sign-in the Arrivals connection is using. If that isn't you, let [buyer] know a reply may be coming.

The message asks only about the red paste, not the blue. For blue, keep planning on Monday 4 January.

## 3. The buyer

> Pilar just called me back: the red ships Monday the 28th. Put it on record.

**Calls `log-supplier-update`**

```json
{"po": "4500018371", "text": "The red ships Monday 28 December.", "how": "phone"}
```

Result:

```json
{
 "request": "SDL-197",
 "recorded": [
  {
   "no": "20",
   "text": "ships Mon 28 Dec",
   "slipped": false
  }
 ],
 "lines": [
  {
   "line": "10",
   "material": "Blue colorant paste, 25 kg drums",
   "neededText": "Wed 30 Dec",
   "promised": "At dock Tue 29 Dec",
   "expectedText": "Mon 4 Jan",
   "status": "late by 2 working days"
  },
  {
   "line": "20",
   "material": "Red colorant paste, 25 kg drums",
   "neededText": "Wed 30 Dec",
   "promised": "Ships Mon 28 Dec",
   "expectedText": "Mon 4 Jan",
   "status": "late by 2 working days"
  },
  {
   "line": "30",
   "material": "Titanium dioxide, 25 kg bags",
   "neededText": "Mon 4 Jan",
   "promised": "Ready Wed 23 Dec",
   "expectedText": "Mon 4 Jan",
   "status": "onTrack"
  }
 ],
 "whatArrivalsDid": "Arrivals handed the PO to the buyer with a note saying why.",
 "reason": "2 lines are expected after the need date: Mon 4 Jan vs Wed 30 Dec (2 working days late)",
 "needsBuyer": true,
 "why": []
}
```

**Claude answers:**

I've recorded it: **the red now ships Monday 28 December, but plan for it to arrive Monday 4 January.** That is 2 working days after you need it on Wednesday 30 December.

| PO 4500018371 | Material | Needed | Promised | Expected | Status |
|---|---|---|---|---|---|
| Line 10 | Blue colorant paste, 200 kg | Wed 30 Dec | At dock Tue 29 Dec | Mon 4 Jan | Late by 2 working days |
| Line 20 | Red colorant paste, 125 kg | Wed 30 Dec | Ships Mon 28 Dec | Mon 4 Jan | Late by 2 working days |

**The buyer now needs to decide what to do.** Arrivals handed them the PO with a note, because both paste lines are expected after the need date. Both are for tinting stock, so the question is whether that stock can last until 4 January or whether to push Iris Colour to expedite. The titanium dioxide (line 30) is still on track.

## What Jira shows afterwards

The Activity tab of the PO's Arrivals panel. The reminder is logged under the person who asked, "via an AI assistant". Names are covered here; Jira shows them. Dates are New York time, the plant's.

![The PO log: Reminded Iris Colour, by the buyer via an AI assistant](mcp-ask-log.png)

## The same minutes in `forge logs -e production`

```
INFO    2026-12-22T01:02:47.555Z 0cd8a03e-d6c1-4719-8308-8a6f5cd338f3 called check-promise via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:02:47.664Z 5a261325-f0fc-40c0-8f79-58f3f5217905 called po-status via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:02:48.376Z 0cd8a03e-d6c1-4719-8308-8a6f5cd338f3 action check-promise {"byPO":true,"meaning":"dock","inTime":"no"}
INFO    2026-12-22T01:02:48.405Z 5a261325-f0fc-40c0-8f79-58f3f5217905 action po-status {"found":true}
INFO    2026-12-22T01:02:58.214Z 02dbc7fc-080c-4c87-b4dc-922acabe0cf6 called ask-supplier-now via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:03:00.236Z 02dbc7fc-080c-4c87-b4dc-922acabe0cf6 action ask-supplier-now {"action":"nudge","by":"buyer","via":"mcp"}
INFO    2026-12-22T01:03:07.680Z 0149449a-006a-4959-99b7-8ec3ed0d8c2a called log-supplier-update via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:03:10.647Z 0149449a-006a-4959-99b7-8ec3ed0d8c2a read reply {"model":"claude-sonnet-5-5","ms":1374,"attempt":1,"usage":{"input_tokens":2417,"output_tokens":177},"statements":1,"needsHuman":false,"dropped":0}
INFO    2026-12-22T01:03:11.911Z 0149449a-006a-4959-99b7-8ec3ed0d8c2a action log-supplier-update {"step":"handToBuyer","changes":1}
```

## Again, with Claude Code's own sign-in

The same first two questions, 22 December 2026, 01:34–01:35 UTC, on production 2.31.0. This time Claude Code 2.1.354 (Sonnet 5.6) connected straight to the Atlassian MCP server, signed in through its own `/mcp` screen, with no bridge. Tool results are left out here; they have the same form as above.

> Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?

**Calls `check-promise`** `{"po": "4500018371", "promisedDate": "2026-12-29", "meaning": "arrives"}`

**Calls `po-status`** `{"po": "4500018371"}`

**Claude answers:**

**No, don't plan on Tuesday 29 December. Plan for Monday 4 January.** Iris Colour kept 2 of their last 6 promises. At the median they run 4 days late, and the dock is closed Saturday 2 January. That is 2 working days after you need the paste.

**PO 4500018371, line 10:** blue colorant paste, 200 kg, for tinting stock
- **Needed:** Wed 30 Dec
- **Promised:** at dock Tue 29 Dec (their words on record: "el azul llega")
- **Expected:** Mon 4 Jan

**Also on this PO:**
- **Line 20, red colorant paste, 125 kg:** at risk. It's needed Wed 30 Dec and expected about then, but there's no date yet: "el rojo todavía sin fecha". That estimate comes from how long their orders usually take.
- **Line 30, titanium dioxide, 1,500 kg for batch B-4476:** on track. It's needed and expected Mon 4 Jan, so there is no slack.

Arrivals is handling the PO. I took "next Tuesday" to mean 29 December and recorded nothing. That date is already on file for the blue paste.

If running out of blue on 30 December would hurt, chase it now. I can ask Iris Colour to confirm the blue and give a date for the red. That message would go to them straight away, so I'll only send it if you say so.

> Ask them for a date on the red paste now.

**Calls `ask-supplier-now`** `{"po": "4500018371"}`

**Claude answers:**

I sent Iris Colour a reminder asking for a date on the red paste (PO 4500018371, line 20). It went to Pilar Ruiz from you, [buyer].

This is exactly what they got:

> Hi Pilar,
>
> A quick reminder about PO 4500018371. Could you confirm dates for:
>
> - Line 20: 125 kg Red colorant paste, 25 kg drums, needed by Wed 30 Dec
>
> A one-line reply is enough.
>
> Thanks,
> [buyer]
>
> Sent by Arrivals for [buyer]. Just reply to this email; [buyer] sees every reply.

The message doesn't ask them to reconfirm the blue paste, which I still expect on Mon 4 Jan rather than Tue 29 Dec.

`forge logs -e production`:

```
INFO    2026-12-22T01:34:44.977Z fb0866c2-9e0f-49f5-96c2-e40a4af4ca45 called check-promise via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:34:45.516Z fb0866c2-9e0f-49f5-96c2-e40a4af4ca45 action check-promise {"byPO":true,"meaning":"dock","inTime":"no"}
INFO    2026-12-22T01:35:04.026Z 35b92836-b506-41e9-87be-52c8c8ec6996 called ask-supplier-now via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-22T01:35:06.210Z 35b92836-b506-41e9-87be-52c8c8ec6996 action ask-supplier-now {"action":"nudge","by":"buyer","via":"mcp"}
```
