# Shoot script: Arrivals (about 2:51)

Record it top to bottom. **Say** is the voice-over, word for word. **Do** is what to click. Every product shot is the production install.

**The story in one line:** a buyer finds out what a supplier's promise is really worth, while there is still time to do something about it.
**Who:** you are the buyer at a paint plant. The plant, your colleagues, the suppliers and the orders are invented.
**The line to remember:** "A promise isn't a date."
**Don't give away early:** what "the week after" really means. Keep it out of the title, the thumbnail and the first minute.

**Before anything else, look up your filming day** in [the day table](#the-day-table). It gives you Tom's exact words and the two dates you say in shots 7 and 8, written below as `<SHIP DAY>`, `<LATE DATE>` and `<NEED DATE>`.

## Timing

| # | Time | Beat | Picture | Voice starts |
|---|---|---|---|---|
| 1 | 0:00–0:07 | "Where are my caps??" | Prop 1: group chat, on a phone | "Seven thirty-one." |
| 2 | 0:07–0:17 | Tuesday. Friday. Wednesday. | Prop 2: the email chain | "The supplier said Tuesday." |
| 3 | 0:17–0:27 | Typing over the date | Prop 3: the spreadsheet | "So I type over the date." |
| 4 | 0:27–0:43 | I ask my own AI: can I believe Tuesday? | Claude Code, over MCP | "Another supplier says Tuesday." |
| 5 | 0:43–0:57 | My AI asks the supplier | Claude Code, then the PO's log in Jira | "The red paste has no date at all." |
| 6 | 0:57–1:10 | One list, three dates | The Arrivals list | "It all lives in one list." |
| 7 | 1:10–1:24 | Tom's text | Prop 4 on a phone, then *Add supplier update* | "Tom at Hollis texts me." |
| 8 | 1:24–1:47 | What it really means | The Arrivals panel | "Except Hollis kept three" |
| 9 | 1:47–2:02 | My call | *Ask to expedite* | "Arrivals has already thanked Tom" |
| 10 | 2:02–2:26 | Raj asks Rovo; Rovo asks me | Rovo chat and its review card | "Raj in planning used to ask me." |
| 11 | 2:26–2:35 | In time | The panel, on track | "Both lines, on time." |
| 12 | 2:35–2:51 | Close | *Copy dates* into a spreadsheet, the list, architecture, name card | "The new dates go back" |

Running long? Cut shot 11's *Hand back* click, then *Copy dates* in shot 12, then trim shot 2. Never cut 4, 5, 7, 8 or 10: shots 4 and 5 are the bonus prize (Best app with Atlassian MCP), and both must be over before 1:00.

---

## Part 1. The pain today, and my AI's answer (57 s)

Put a small caption in the lower left on shots 1 to 3: **Re-enactment**. Every caption uses the style in [THEME.md](THEME.md#film).

The props are staged. What they show comes from buyers' own words ([USER.md](../USER.md) §2–3):
- "PO goes out, supplier confirms, then the ship date moves. Then moves again." ([a buyer, Reddit](https://www.reddit.com/comments/1re436e/))
- "I have all of our open PO's exporting to an MS Excel spreadsheet every day." ([a purchasing lead, Reddit](https://www.reddit.com/comments/wpw4sm/))
- "we're forced to update the due date", so every PO looks on time. ([an Epicor user](https://www.epiusers.help/t/po-dates-due-date-promise-date/126544/5))
- Planners ask for updates by email, on Teams and in person. Our sources don't mention a WhatsApp group; the chat is our way of showing it, so don't call it typical.

### Shot 1 · The group chat (0:00–0:07)
**Say:** "Seven thirty-one. Four thousand tins of paint, filled. And nothing to close them with."

**Prop 1:** [shoot-props/chat.html](shoot-props/chat.html), group *Filling line*:

| Time | Who | Message |
|---|---|---|
| 07:31 | Marta (line 2) | where are my caps?? |
| 07:31 | Marta (line 2) | 4,000 tins filled and nothing to close them with |
| 07:33 | Raj (planning) | sheet says they came Tuesday |
| 07:34 | Joe (goods in) | nothing came Tuesday |
| 07:38 | Raj (planning) | any update?? |
| 07:39 | Marta (line 2) | I've got 6 people standing here |
| 07:40 | You | chasing them now |

**Film:** the phone in your hand, filmed by a second phone, or its screen recording. Start on "where are my caps??" and scroll slowly to "chasing them now".
**Sound:** two or three message pings, then nothing.

### Shot 2 · The email chain (0:07–0:17)
**Say:** "The supplier said Tuesday. Then Friday, for sure." (pause) "Now she's out of the office."

**Prop 2:** [shoot-props/inbox.html](shoot-props/inbox.html), full screen on the laptop. Subject: *RE: RE: FW: PO 4500018120 caps (URGENT)*

| When | Who | Message |
|---|---|---|
| 3 weeks ago | Gwen, Marlow Closures | Hi, all good, caps will be with you **Tuesday**. |
| last Wednesday | You | Hi Gwen, they didn't arrive yesterday. Any news? |
| last Thursday | Gwen | Sorry! Small delay on the press. **Friday** for sure. |
| Monday | You | Hi Gwen, nothing on Friday either. Can you check? |
| automatic reply | Gwen | I am out of the office until **Wednesday** with limited access to email. |

**Film:** screen recording. Rest the pointer on each day (Tuesday, Friday, Wednesday) as you say it.

### Shot 3 · The spreadsheet (0:17–0:27)
**Say:** "So I type over the date. And again. And the proof that she always slips? I just deleted it."

**Prop 3:** [shoot-props/tracker.html](shoot-props/tracker.html), full screen. It looks like *Open POs MASTER v7 (use this one).xlsx*. The top row is the caps; its notes say *Gwen says definitely*. Other cells say *no reply*, *half Thu, half ?*, *Raj has a different date* and *ship date or arrival date?*
**Film:** screen recording. The outlined ETA cell in the top row is a real, editable cell showing *Tue*. Click it, press ⌘A, type `Fri`. Press ⌘A again, type `Wed??`. Type as you speak.
**On-screen quote, last 4 s:** *"PO goes out, supplier confirms, then the ship date moves. Then moves again."* A buyer, on Reddit

### Shot 4 · I ask my own AI (0:27–0:43) · *Atlassian MCP*, no "Re-enactment" caption
**Say:** "Another supplier says Tuesday. This time I ask my own AI. Should I believe it?" (let the answer appear) "No. Plan for Monday. They've kept two promises out of six."

**Client:** Claude Code in a terminal, connected to Arrivals beforehand (prep step 6).
**Do:** type exactly: `Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?`
**Appears:** calls to `check-promise` and often `po-status`, then the answer. On 22 December it was: *"No, don't plan on Tuesday 29 December. Plan for Monday 4 January … Iris Colour has kept 2 of their last 6 promises."* Cut the wait (about 15 s); hold 4 s on the first line of the answer and on *2 of their last 6*.
**Works on any filming day:** four days after a Tuesday is a Saturday, so Arrivals plans for the Monday after.
**Caption:** *Claude Code, using Arrivals through the Atlassian MCP server.*
**Why it's here:** it answers the opening ("the supplier said Tuesday"), and the bonus judges see it in the first minute. It doesn't give away shot 8, which is about a different supplier and Tom's "the week after".

### Shot 5 · My AI asks the supplier (0:43–0:57) · *Atlassian MCP*
**Say:** "The red paste has no date at all. So my AI asks them. As me, in Jira. And Jira writes down who asked."

**Client:** the same Claude Code window, same conversation. Its last answer already says the red paste has no date.
**Do:**
1. Type exactly: `Ask them for a date on the red paste now.` It calls `ask-supplier-now`. Cut the wait.
2. Hold 3 s on the answer, which quotes the message Arrivals sent: *"Could you confirm dates for: Line 20: 125 kg Red colorant paste…"*
3. Cut to PO 4500018371 in Jira, panel › **Activity**. Hold 5 s on the top entry: *Reminded Iris Colour (sent as you)*, by *your name via an AI assistant*. The bonus rests on this shot: an outside AI acted, and Jira says who asked.

**Caption:** keep shot 4's caption up.
**Blur:** only your surname, so the log visibly names a person.
**Rehearsed on production on 22 December:** the whole conversation, with every tool call, is in [proof/mcp-agent-transcript.md](proof/mcp-agent-transcript.md). The wording changes every time; retake if the answer doesn't quote the message.

---

## Part 2. The golden journey (production)

### Shot 6 · One list, three dates (0:57–1:10)
**Say:** "It all lives in one list. Arrivals writes to each supplier for me, and reads what they answer. It keeps three dates: when I need it, what they promised, and when to really expect it."

**Do:**
1. Sidebar → *Supplier deliveries* → Queues → **Arrivals**. Hold 3 s on the four counts.
2. Move the pointer slowly down **Most urgent deliveries**. As you say the three dates, point at a dashed line (*Needed*), a diamond (*Promised*) and a dot (*Expected*).
3. Open PO **4500018342** (select the **At risk** count, then click the number). Expand the **Arrivals** panel on the right. It says *Waiting for Tom Reyes' reply*.

### Shot 7 · Tom's text (1:10–1:24)
**Say:** "Tom at Hollis texts me. Two thousand tins on `<SHIP DAY>`. The rest, the week after. Sounds fine."

**Prop 4:** [shoot-props/tom.html](shoot-props/tom.html) on the phone, opened with your ship day: `tom.html?day=thu`. Tap the screen and Tom's text arrives.
**Do:**
1. Film the phone: tap, the text appears, hold 3 s. Caption: **Re-enactment**.
2. Back in Jira, in the panel: **Add supplier update**.
3. *How did they tell you?* → **Text or chat message**.
4. Under *What they said*, type exactly (with your ship day): `we can ship 2000 tins thu, rest the week after – waiting on coil`
5. Click **Add update**. It takes about 8 s. Cut the wait.

*Why a text and not an email?* Arrivals reads emailed replies by itself, but outgoing mail is switched off on the demo site ([BLOCKERS.md](../BLOCKERS.md) §1). A text goes through the same reading, so nothing is faked. Don't say or show that an email arrived.

### Shot 8 · What it really means (1:24–1:47)
**Say** (slower): "Except Hollis kept three of their last nine promises. They usually run three days late." (pause on the timeline) "So 'the week after' means `<LATE DATE>`. And we fill those tins on `<NEED DATE>`."

**Do:**
1. Scroll so the panel's headline is at the top: *Needs you · Expected … · needed …*. Hold 4 s on the timeline without moving: the red dot sits to the right of the dashed line.
2. Scroll to **Details**. Hold 4 s on Tom's quoted words and the sentence under them, *At the median their promises run 3 days late (6 of the last 9 were late)*.
**Caption, last 4 s:** *Every date it records must quote the supplier word for word.*
**Sound:** drop the music when you say the late date.

### Shot 9 · My call (1:47–2:02)
**Say:** "Arrivals has already thanked Tom, and asked about the lids he forgot. The late date, it leaves to me. So I ask him to hurry."

**Do:**
1. Scroll the request's comments to the reply to Tom, *Thanks Tom, noted for PO 4500018342…*, and hold 3 s on *Do you also have a date we can plan with for: Line 20*.
2. In the panel's purple box click **Ask to expedite**. Hold 3 s on the draft.
3. Click **Send**. The panel says *You're handling this PO*.
**Blur:** the draft and the comment are signed with your first name.

### Shot 10 · Raj asks Rovo; Rovo asks me (2:02–2:26) · *Rovo agent*
**Say:** "Raj in planning used to ask me. Now he asks Rovo." (let the answer be read) "Then Tom calls: the coil came in early. I tell Rovo. It shows me what it's about to record, and waits for my yes."

**Do:**
1. On the same request click **Ask Rovo**, start a new chat, open the agent switcher and pick **Arrivals**.
2. Type exactly: `Will the tins for filling run FR-2201 make it?`
3. Wait about 15–30 s (cut). Hold 3 s on the answer. In rehearsal: *"The tins for filling run FR-2201 are late and at risk, with the full quantity expected by Fri 8 Jan"*, then each line with Tom's words.
4. Type exactly: `Tom at Hollis just called: good news, coil came in early, all 4000 tins and the lids ship tomorrow. Log it on PO 4500018342.` (On some days, *ship monday* instead of *ship tomorrow*: see the day table.)
5. On Rovo's card, *Please review · Log a supplier update*, hold 2 s, scroll the chat down a little and click **Confirm selected**.
6. Wait for the answer (cut). Close Rovo and reload the page.

**Rehearsed on production on 21 and 22 December:** both prompts worked, and the update was recorded only after **Confirm selected**. Rovo words its answers differently each time, so retake if the first answer doesn't say "late".
**Blur:** Rovo's first answer names you as the person handling the PO.
**If Rovo is slow or refuses:** use the panel instead: **Add supplier update** → **Phone call** → `good news, coil came in early, all 4000 tins and the lids ship tomorrow` → **Add update**. Retake Rovo later, after a reset.

### Shot 11 · In time (2:26–2:35)
**Say:** "Both lines, on time. And I found out while I could still fix it. Not at seven thirty-one."

**Do:** scroll to the panel: **On track**, two green dots left of the dashed lines. Hold 4 s. Click **Hand back to Arrivals**.

---

## Part 3. The close (16 s)

### Shot 12 (2:35–2:51)
**Say:** "The new dates go back into the spreadsheet in one paste." (pause) "A promise isn't a date." (beat) "Now I can tell the difference."

**Do:**
1. **Copy dates, 4 s.** Before recording, open the Arrivals list, click **Refresh**, and have an empty spreadsheet (Excel, Numbers or Google Sheets) open. Click **Copy dates**, press ⌘A, then ⌘C. Cut to the spreadsheet: click cell A1 and press ⌘V. Hold 2 s on the filled rows. It answers shot 3, where you typed over the date.
2. The Arrivals list, 4 s. The tins are no longer among the late lines.
3. [cards/architecture.png](cards/architecture.png), full screen, 4 s, no voice. Hold it still.
4. [cards/end.png](cards/end.png), the name card, 4 s: Arrivals, what it is, and the repo address.

---

## The day table

Arrivals works in **New York time**, and the example data is built around the New York date. In India, the New York date changes at 10:30 in the morning. **Reset and film within the same New York day**: start after 10:30 IST.

Dates calculated with the app's own date code, assuming Christmas Day and New Year's Day as closed days. The Monday 21 December row was also seen on production. Always say what the panel shows; if it differs from the table, trust the panel.

| Film on (New York date) | Ship day, shot 7 | `<LATE DATE>` | `<NEED DATE>` | Working days late | Shot 10: "the lids ship …" |
|---|---|---|---|---|---|
| Mon 21 Dec | `thu` | Friday the 8th | Mon 4 Jan | 4 | `tomorrow` |
| Tue 22 Dec | `thu` | Friday the 8th | Tue 5 Jan | 3 | `tomorrow` |
| Wed 23 Dec | `thu` | Friday the 8th | Wed 6 Jan | 2 | `tomorrow` |
| Thu 24 Dec | `mon` | Friday the 15th | Thu 7 Jan | 6 | `monday` |
| Mon 28 Dec | `tue` | Friday the 15th | Fri 8 Jan | 5 | `tomorrow` |
| Tue 29 Dec | `thu` | Friday the 15th | Mon 11 Jan | 4 | `tomorrow` |
| Wed 30 Dec | `thu` | Friday the 15th | Tue 12 Jan | 3 | `tomorrow` |
| Thu 31 Dec | `mon` | Friday the 22nd | Wed 13 Jan | 7 | `monday` |
| Mon 4 Jan | `tue` | Friday the 22nd | Thu 14 Jan | 6 | `tomorrow` |
| Tue 5 Jan | `thu` | Friday the 22nd | Fri 15 Jan | 5 | `tomorrow` |
| Wed 6 Jan | `thu` | Friday the 22nd | Mon 18 Jan | 4 | `tomorrow` |
| Thu 7 Jan | `fri` | Friday the 22nd | Tue 19 Jan | 3 | `tomorrow` |
| Fri 8 Jan | `mon` | Friday the 29th | Wed 20 Jan | 7 | `monday` |
| Mon 11 Jan | `tue` | Friday the 29th | Thu 21 Jan | 6 | `tomorrow` |
| Tue 12 Jan | `thu` | Friday the 29th | Fri 22 Jan | 5 | `tomorrow` |
| Wed 13 Jan | `thu` | Friday the 29th | Mon 25 Jan | 4 | `tomorrow` |
| Thu 14 Jan | `fri` | Friday the 29th | Tue 26 Jan | 3 | `tomorrow` |
| Fri 15 Jan | `mon` | Friday the 5th | Wed 27 Jan | 7 | `monday` |

Don't film on a weekend, Christmas Day or New Year's Day: "ship tomorrow" would name a day nobody ships.
For a later day, rehearse once and read the two dates off the panel. The `monday` wording in shot 10 hasn't been tried on production, so rehearse it too.

---

## Prep checklist

1. [ ] **Reset, on the filming day:** Jira settings (⚙) → Apps → **Arrivals setup** → **Example data** → **Reset example data** → **Reset**. It takes about a minute and is the only reset you need. It gives 14 new requests with new keys, so find the main one by its PO number, 4500018342.
2. [ ] **Starting state:** PO 4500018342 (Hollis Can Co., 4,000 tins and 4,000 lids) is **At risk**, *Waiting for Tom Reyes' reply*. 3 POs need you, or 4 after the first hourly run in New York office hours.
3. [ ] **Rehearse once end to end**, write down the two dates, then reset again.
4. [ ] **Don't reinstall the app.** That turns the MCP switch off.
5. [ ] **MCP switch on:** admin.atlassian.com → Apps → Sites → your site → Connected apps → *Arrivals - supplier deliveries* → Details → Tools → **Enable tools**. It was on at the last check, on 21 December.
6. [x] **MCP client: done (22 December).** Claude Code is signed in directly to Arrivals (server `arrivals`, 7 tools), and the Arrivals skill is in the demo folder. Start it with `cd ~/codegeist-mcp-demo && CLAUDE_CONFIG_DIR=~/claude-accounts/him claude --model sonnet --allowedTools mcp__arrivals Skill`, then `/clear`. Shots 4 and 5 were rehearsed this way on production, about 12 s each; the flags let Claude use the Arrivals tools without asking you mid-shot. The rehearsal ran without the chat window (`-p`), so ask shot 4's question once in the window before filming. If `/mcp` ever shows `arrivals` as signed out, choose it and **Authenticate** again. The sign-in page and Claude's welcome banner show your email: never record them.
7. [ ] **Tours:** open the list, a PO panel and setup once and close each tour, so none appears mid-shot.
8. [ ] **Screen:** 1920 × 1080, browser full screen, zoom 110%, light theme, one tab. Collapse the sidebar after opening the list, because it lists other apps. Do Not Disturb on, on the laptop and the phone. Terminal font 20 pt or larger.
9. [ ] **Privacy:** your name shows on the request, in the comments and in **Activity**, and your picture at the top right. Film full screen without the address bar, and blur the name, picture, email address and site address in the edit. The one exception is shot 5: keep a name readable in the log entry (yours, or your first name with the surname blurred), because the shot is about Jira naming who asked.
10. [ ] **Props:** open all four, and `tom.html` with the right `?day=`. To open them on a phone, run `python3 -m http.server 8000` in `submission/shoot-props` and go to `http://<your laptop's IP>:8000/chat.html` on the same Wi-Fi.
11. [ ] **AI reading budget:** each take of shot 7 or 10 uses one paid reading, about 1 cent, from a shared limit of $1 an hour. A few takes are fine; dozens in an hour are not.

## Recording tips

- **Screen:** QuickTime (File → New Screen Recording) or OBS at 1920 × 1080, 30 fps. **Phone shots:** held sideways, 1080p.
- **Voice:** record it separately in a quiet, soft-furnished room, 15–20 cm from the mic, peaks at −12 to −6 dB. Read each line twice. Dry and practical, like someone who has done this job for years.
- **One take per shot.** Hold still for 2 s before and after each action.
- **Cut:** the reading after **Add update**, Rovo's and Claude's waits, page loads. **Never cut or speed up:** the timeline with the red dot, Rovo's review card, the expedite draft.
- **Order matters:** shots 5, 7, 9, 10 and 11 change orders. Film 4 and 5 together, right after the reset, so the red paste still has no date and the reminder is the top entry in the log. If a later one goes wrong, reset and start again from shot 6; you don't need shots 4 and 5 again. In shots 7 and 10 you can also undo a wrong update: panel → **Activity** → **Undo**.
- **Music:** a low pulse in Part 1, nothing on the late date in shot 8, calmer and warmer from shot 11. Use only music you may publish.

## YouTube

**Title**

```text
Arrivals · Your supplier said Tuesday. Should you believe it?
```

**Description** (delete the lines in brackets that don't apply)

```text
Your supplier said Tuesday. Should you believe it?

A buyer's own AI asks Arrivals through the Atlassian MCP server, then asks the supplier.

Suppliers promise a date, then the date moves. Buyers type the new one over the old one, and the evidence disappears. Arrivals, an app for Jira Service Management, asks suppliers for delivery dates, reads their replies in their own words, and checks every promise against how that supplier kept the last ones. When an order will really be late, it goes to the buyer with the supplier's words and the next step.

Built on Atlassian Forge, with Forge LLM, a Rovo agent and tools on the Atlassian MCP server.

Code and install guide: https://github.com/thexplorers42/arrivals
Built for Codegeist 2026.

Disclosures: the opening and Tom's text message are re-enactments; the chat, emails, spreadsheet and people in them are invented. The paint plant, its suppliers, orders and past promises are example data. Each supplier's order-to-receipt history is real (BPI Challenge 2019). Outgoing email is off on the demo site, so the supplier's answers are entered as a text message and a phone call instead of arriving by email. The planner's and the plant manager's questions are asked from the same demo account. Every app screen, Rovo answer and MCP answer is real output from the production app. Waits are shortened. Names and addresses are blurred.
[The narration is an AI voice.]
[Music: title, author, licence.]

Sources: BPI Challenge 2019, van Dongen, B. (2019), 4TU.ResearchData, doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1, CC BY 4.0. Buyer's quote: reddit.com/comments/1re436e
```

**Thumbnail:** upload [devpost/thumbnail-youtube.png](devpost/thumbnail-youtube.png) (1280 × 720).

**Settings:** Public (the rules require it); not made for kids; under 5 minutes. Then paste the link into Devpost, `README.md` and `submission/DEVPOST.md`.
