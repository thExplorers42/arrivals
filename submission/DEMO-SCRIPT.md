# Demo film: story brief, script and shot list (Arrivals)

> **Filming? Use [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md).** It is written for the redesigned screens and has the props, the exact clicks and the YouTube text. This file is the earlier story brief, kept for its sources.

Written with the story-first-demo-film skill. Target length: **2:57** (hard limit for Codegeist: under 5:00; keep it under 3:00).
Every claim below is checked against the code and the README. Dates shown are from a run on Mon 21 Dec 2026; the sample project is built relative to the day it is set up, so the dates in the real recording will differ (the runbook says how to pick the reply text).

## The six answers

1. **Whose moment?** A buyer at a paint plant, Monday 7:40 a.m., before the first coffee. Sixty-odd suppliers, a few hundred open order lines, and one question they can't answer yet: which of these will stop a filling run this week? The feeling is low, familiar dread: everything looks fine until it suddenly isn't.
2. **Why do today's options fail them?** Every tool keeps one date per line: the supplier's latest "yes". When the date moves, the buyer overwrites it, and the evidence that this supplier always slips is gone. Suppliers won't log in to yet another portal, so the chasing stays in email, retyped by hand. "PO goes out, supplier confirms, then the ship date moves. Then moves again." (a buyer, on Reddit)
3. **The one reframing insight.** *A promise is not a date. Check every promise against how that supplier keeps them.* The line a viewer repeats: **"Their 'the week after' means Friday the 8th."** Arrivals keeps three dates per line (Needed, Promised, Expected), and Expected is the promise moved by the supplier's own record.
4. **What makes it real?**
   - A sourced number from a real purchasing log: in the BPI Challenge 2019 log of a paint and coatings company, only 24.1% of 120,128 goods order lines from 2018 ever had a supplier confirmation recorded. So three in four never did (DATA.md).
   - The supplier's record uses **real** order-to-receipt history: Hollis is backed by BPI vendor_0165, usually 36 days, most orders in 22–49 days, over its last 200 orders.
   - A real email lands in a real mailbox, and the reply comes back from it. This needs the site's outgoing mail on; otherwise use the phone path in the runbook.
   - Reply reading is measured: 72 of 72 labelled replies correct, 0 harmful errors (eval/RESULTS.md).
5. **The one strong example, start to finish.** PO 4500018342 to Hollis Can Co.: 4,000 5 L tins and 4,000 lids for filling run FR-2201. Arrivals asked Tom at Hollis for dates, as the buyer. Tom replies from his phone: "we can ship 2000 tins thu, rest the week after – waiting on coil". Seconds later the PO shows the split, with each half quoted. Against Hollis's record, the second half lands Fri 8 Jan, four working days after the run. Arrivals writes back to Tom with what it noted, asks about the lids he didn't mention, and hands the PO to the buyer. The buyer presses **Ask to expedite**, edits one line and sends. Tom finds coil and says all the tins and the lids ship tomorrow. Expected moves before the run, the buyer hands the PO back, and Arrivals carries on.
6. **How does the person end?** 8:05, Monday. Three POs needed them, and those got their full attention. Planning got its answer from Rovo without asking. Closing line: **"Everything else was asked, answered and written down, in the supplier's own words, before I got here."**

## Choices

- **Hook:** a lived moment in the first person, the Aevy short's shape. The twist ("the week after" really means after the run) is held for the middle third (about 1:20). Nothing before it gives it away: the title says "Arrivals", not "predicts late deliveries".
- **Register and music:** calm competence over low Monday-morning tension. A soft, steady pulse under the opening, opening up warmer after the save. No drama stings.
- **Voice:** first person, mid-30s to 40s, practical, dry, unhurried, someone who has done this job for years. The buyer on screen is the demo site's admin account, so the voice should fit that account's name (or change the account's display name for filming; see the runbook). Why: the story is the buyer's morning, and a narrator in the third person would turn it back into a tour.
- **Narration share:** about 60%. The product's own words carry the middle: Tom's reply, the panel's "4 working days late", the read-back email, the hand-off note and the Rovo answer, all read on screen without voice-over where possible.
- **Tech in the story:** one idea, because it is the point: the reply is read by AI, but **every fact must quote the supplier word for word**, or it is dropped. One caption. The one exception is beat 9b. It shows a real MCP client (Claude Code) for 12 seconds, because MCP is the lead bonus and the rules ask the video to show bonus specifics. Forge and JSM go in the Devpost text, not the film.
- **Nearest reference:** the Aevy short (moment → failure → insight → product in that moment → the trade-off). From the Maga demo, borrow the late second point of view: the planner appears only near the end.
- **Real-world footage:** one phone recording of the supplier's side. The email arrives in an ordinary mail app, Tom types the reply and sends. Nothing else is filmed off-screen.
- **Length:** 2:57. The example needs about 1:30 to reach its payoff without cuts that lose the thread; the MCP beat adds 12 s.

## Beats → shots

| # | Time | Beat | Line (voice, or caption) | Picture | Sound |
|---|---|---|---|---|---|
| 1 | 0:00–0:12 | Moment | "Monday, seven-forty. Sixty suppliers, a few hundred open lines, and one question I can't answer yet: which of these stops a filling run this week?" | The open-PO report in a spreadsheet, slow scroll down hundreds of rows (sample report from the admin page, pasted into Numbers or Excel). | Low pulse. Keyboard. |
| 2 | 0:12–0:28 | Failure | "Every supplier says yes. Then the date moves. Then it moves again. And my spreadsheet only keeps the latest yes." Caption: *"PO goes out, supplier confirms, then the ship date moves. Then moves again." A buyer, on Reddit* | The ETA cell being overwritten, once and then again (real typing in the sheet). | |
| 3 | 0:28–0:38 | Scale | "In one real purchasing log from a paint maker, three in four order lines never had a supplier confirmation recorded." Caption: *BPI Challenge 2019, 120,128 order lines from 2018* | Hold on the spreadsheet, rows blurred behind the caption. | |
| 4 | 0:38–0:58 | Insight + product | "So I stopped tracking promises, and started tracking how suppliers keep them. Arrivals asks every supplier for dates, as me, in plain email. They just reply. No portal, no login." | The Arrivals list in Jira: Needs you / At risk / All open tabs, the three date columns. Then the PO request for Hollis: the panel reading "Waiting for Tom Reyes's reply since …". | Pulse eases. |
| 5 | 0:58–1:12 | The supplier's side | (No voice.) Tom's reply on screen. | **Phone recording:** a mail app showing the email from the buyer: "PO 4500018342 · Hollis Can Co.", lines and needed dates, and the footer "Sent by Arrivals for …". Thumb types: *we can ship 2000 tins thu, rest the week after – waiting on coil*. Send. | The phone's own send sound. |
| 6 | 1:12–1:40 | The twist | "Thursday, and the rest the week after. Sounds fine." (beat) "But Hollis has kept three of their last nine promises. At the median, their dates run three days late. So 'the week after' means Friday the eighth. Four days after the filling run." Caption, under the panel: *Every date it reads must quote the supplier word for word.* | Back in Jira, the same request: Tom's comment appears; the panel updates. The two halves of line 10, each with Tom's words in quotes; **Expected Fri 8 Jan · needed Mon 4 Jan**; lozenge **4 working days late**; the "Why" sentence naming the record. | Pulse stops on "Friday the eighth". |
| 7 | 1:40–2:00 | Who does what | "The routine part is already done. Arrivals wrote back to Tom with what it noted, and asked about the lids he forgot. The decision, it handed to me." | Scroll the thread: the read-back as the buyer ("Thanks Tom, noted for PO 4500018342 … Do you also have a date we can plan with for: Line 20 …"), then the internal note "Needs you: Line 10 is expected after the need date …" with Tom's quote, then JSM's **Assigned to me** queue with the PO in it. | |
| 8 | 2:00–2:20 | The save | "Two weeks before the run is when you can still fix it." | **Ask to expedite** → the draft opens; the buyer edits one line and sends. Cut (marked as later in the upload text): Tom's answer arrives, *good news, coil came in early, all 4000 tins and the lids ship tomorrow*. The panel turns **On track**, Expected before the need date for both lines (checked in production: proof/golden-journey.txt, 3b). The buyer presses **Hand back to Arrivals**. | Warmer music enters. |
| 9 | 2:20–2:35 | Nobody asked me | "And Raj in planning didn't ask me anything." | Rovo chat with the **Arrivals** agent: *Will the tins for filling run FR-2201 make it?* The answer lists PO 4500018342 with the dates and Tom's words. | |
| 9b | 2:35–2:47 | Their own AI | "Our plant manager never opens Jira. Their AI assistant asks Arrivals directly." Caption: *Arrivals' seven tools, through the Atlassian MCP server* | **Claude Code** (a real MCP client) with the Arrivals server connected. Typed: *Which lines for next week's filling runs are late or at risk?* The tool call `late-lines` shows, then the answer: the late and at-risk lines, each with its expected date and the supplier's words. | |
| 10 | 2:47–2:57 | Resolution | "Eight-oh-five. Three POs needed me. Everything else was asked, answered and written down, in the supplier's own words, before I got here." Title on the product frame: **Arrivals**. Under it: *Supplier delivery follow-up in Jira Service Management*. | The Arrivals list, **Needs you** tab, with the remaining POs that need a person. Hold. | Music resolves. |

## Recording runbook (exact steps on the demo site)

Prepare once:
1. **Fresh sample.** Jira settings › Apps › **Arrivals setup** › **Reset example data** › **Reset**, on the day of recording. The 14 POs are dated relative to that day, and the hero PO is waiting on Tom Reyes.
2. **Outgoing mail (human).** JSM sends Arrivals' emails only when the site's outgoing mail is on (Jira settings › System › Outgoing mail). On the demo site a provisioning bot turned it off on 17 Dec (BLOCKERS.md). If it stays off, beats 5 and 8 use the phone path instead: Tom calls, and the buyer adds his words with **Add supplier update › Phone call**. Everything after that is identical, but drop the phone recording and the line "A real email lands in a real mailbox".
3. **The supplier mailbox (human).** The sample contact for Hollis uses a plus-addressed variant of the site owner's email, so Arrivals' email reaches the owner's inbox. To reply *as Tom*, either set up "send mail as" for that plus address in the mailbox, or forward the email back to the project's JSM address from that address. Check once that a reply lands on the request within a minute (BLOCKERS.md, "To verify").
4. **Account name.** The buyer on screen is the site admin account. If the narration's voice should match a different name, change the account's display name in the Atlassian profile before filming, and change it back afterwards.
5. **Reply text with the right weekdays.** On the recording day D, the hero needs its tins and lids 8 working days out. Use: *"we can ship 2000 tins &lt;weekday of D+3&gt;, rest the week after – waiting on coil"*. Check that the panel shows the second half after the need date. To rehearse, run the whole journey once on the hero PO with **Add supplier update**, then **Reset example data** before the real take. For the save, use *"good news, coil came in early, all 4000 tins and the lids ship tomorrow"*: it must name the lids, or line 20 stays at risk.

Takes, in order:
1. Spreadsheet takes (beats 1–3): open the sample open-PO report in a spreadsheet app (the Arrivals list › **Import orders** › **Use an example report**, then copy the text). Scroll, then overwrite one ETA cell twice.
2. The Arrivals list (beat 4): the project sidebar › Arrivals. Hold on the four counts, then click into PO 4500018342.
3. Phone take (beat 5): open the email on a phone and type the reply. Record the screen.
4. Jira take (beats 6–7): keep the request open while the reply arrives (refresh once). Expand the Arrivals panel. Scroll the activity to the read-back and the internal note. Open Queues › **Assigned to me**.
5. The save (beat 8): Arrivals panel › **Ask to expedite** › edit › **Send**. Then reply from the phone with the save text. Refresh, wait for **On track**, then press **Hand back to Arrivals**.
6. Rovo (beat 9): top bar › **Ask Rovo** › change agent › **Arrivals** (the greeting shows the account's first name, so start the shot after the agent is chosen). Ask: *Will the tins for filling run FR-2201 make it?*
7. MCP (beat 9b), prepare once: run `claude mcp add --transport http arrivals https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`. Then, in Claude Code, `/mcp` › arrivals › Authenticate, and sign in as the demo account. The tools must be switched on for the installation first (JUDGE-INSTALL step 6). For the take, start a fresh session and clear the screen, because Claude Code's welcome banner shows the account's email. Then ask: *Which lines for next week's filling runs are late or at risk?* Approve the `late-lines` call, and hold on the answer.
8. Close (beat 10): the Arrivals list, Needs you tab.

Crop or blur: the account avatar (top right), the Atlassian cookie banner (click **Only necessary** before filming), other apps' entries in the sidebar, and the site host in the address bar.

## Disclosures (upload text and AUDIT.md, never in the film)

- The voice (if text-to-speech) and the music are AI-generated or licensed; name them in the upload text.
- The buyer, Tom Reyes, Hollis Can Co., Raj and the PO lines are sample data. Hollis's order-to-receipt history is real (BPI Challenge 2019, vendor_0165, CC BY 4.0); its promise record is sample data.
- Both supplier replies are scripted and typed live. The save (beat 8) is joined from a later take, so the wait for Tom's answer is cut.
- The planner's Rovo question is asked from the same demo account, and so is the plant manager's question in Claude Code (beat 9b).
- Waiting for the comment trigger (a few seconds) may be shortened.

## Sources for what the film says

| Line | Source |
|---|---|
| "PO goes out, supplier confirms, then the ship date moves. Then moves again." | A buyer at a mid-size manufacturer, https://www.reddit.com/comments/1re436e/ (USER.md §3) |
| "Sixty suppliers" | A buyer's own description, "more than 60 suppliers across 1,200 part numbers", https://www.reddit.com/comments/1c28yla/_/kz8pg35/ (USER.md §1) |
| "three in four order lines never had a supplier confirmation recorded" | BPI Challenge 2019: 24.1% of 120,128 goods order lines from 2018 had an order confirmation recorded (DATA.md; `data/scripts/bpi2019_analyse.py`) |
| "kept three of their last nine promises … their dates run three days late at the median" | The sample supplier's promise record (sample data, disclosed), as the panel's "Why" sentence shows it: "At the median their promises run 3 days late (6 of the last 9 were late), so expect Fri 8 Jan" |
| "Every date it reads must quote the supplier word for word" | `app/src/core/extract.js` (quote check); README "How it works" |
| The 72/72 reading result (Devpost text, not the film) | eval/RESULTS.md: 48/48 plus a held-out 24/24, 0 harmful |

## Stranger test (fill in after the cut)

- Problem felt within ~10 s?
- One repeatable line? (target: "their 'the week after' means Friday the 8th")
- One example seen through to the payoff (asked → replied → read → late → handed over → expedited → saved → handed back)?
- Twist still a surprise at ~1:20?
- Not yet listened to by a human:
