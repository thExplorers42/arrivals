# Arrivals: the simple script (about 2 minutes)

This replaces the voice-over in [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md). Recording tips, backup steps and the YouTube text are still there.

**Film on Tuesday 22 December (New York date). Don't reset the example data.** This script follows one order, PO 4500018371 from Iris Colour, and it is already in the right state. After a reset it would no longer say *Needs you*.

| # | Say | Show and do |
|---|---|---|
| 1 | "Hey, I'm [name]. Imagine I'm a buyer at a paint factory. My job is to make sure everything we need gets here on time. Next week, we need blue paste. Without it, we can't make blue paint." | You on camera |
| 2 | "Our supplier says it will arrive on Tuesday. We need it on Wednesday. Sounds fine, right?" | You on camera |
| 3 | "But I've heard that before. Another supplier told me Tuesday. Then Friday. Then she was out of the office." | [shoot-props/inbox.html](shoot-props/inbox.html). Add `?n=YourName` to the address to show your first name. Point at *Tuesday*, *Friday*, *Wednesday* |
| 4 | "And every time a date changes, I type over the old one. So nobody remembers who is always late." | [shoot-props/tracker.html](shoot-props/tracker.html). Click the outlined cell, press ⌘A, type `Fri` |
| 5 | "That's why we built Arrivals. It lives inside Jira, and it remembers how suppliers kept their promises." | The Arrivals list. Hold 3 s |
| 6 | "I can just ask my own AI assistant. It talks to Arrivals through Atlassian's MCP server. So, should I believe Tuesday?" | Claude Code. Type `Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?` Cut the wait |
| 7 | "It says no. Plan for the Monday after. This supplier is usually late." | Hold 4 s on the first lines of the answer |
| 8 | "Here's that order in Jira. The dashed line is when we need it. The diamond is what they promised. And the red dot is when it will really get here. Too late." | The order, **Arrivals** panel. Point at each on *Line 10 · Blue colorant paste* |
| 9 | "Most of the time, Arrivals asks suppliers and reads their replies for me. It only comes to me when I need to decide something. Like now." | Hold on the purple box |
| 10 | "So I ask them to hurry. The message is already written. I check it, and send it." | **Ask to expedite** → wait for the draft, hold 3 s → **Send** |
| 11 | "And the person planning the work doesn't have to chase me. They ask our Rovo agent, right here in Jira, and get the same answer." | **Ask Rovo** → agent menu → **Arrivals** → type `Will the blue paste on PO 4500018371 arrive in time?` Cut the wait, hold 3 s |
| 12 | "All my other orders are here too. And when I need the dates in my spreadsheet, I copy them all at once." | The Arrivals list → **Copy dates** → ⌘A, ⌘C → an empty spreadsheet, cell A1, ⌘V |
| 13 | "I can't make every supplier arrive on time. But now I find out while I can still do something about it." | You on camera, or the filled spreadsheet |
| 14 | "Arrivals. Your supplier said Tuesday. Should you believe it?" | [cards/end.png](cards/end.png). Hold 3 s |

## Good to know

- **Send only once.** To practise shot 10, click **Cancel** instead of **Send**. After **Send**, the purple box goes away. Film shots 6 to 9 before it.
- **The AI words its answers differently each time.** Ask again if Claude doesn't say "Monday 4 January" in the first lines, or if Rovo doesn't say the paste will be late.
- **Hide your surname and email.** Claude's answer and Rovo's answer can name you near the end, so crop or blur that. Claude's welcome banner shows your email: type `/clear` before recording.
- **Checked on 22 December, 16:00 UTC, on production:** both AI questions and the draft message. The message was not sent, so the order is untouched.

## YouTube

Use the title, description and thumbnail in [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md#youtube), and set the video to **Public**. Replace its *Disclosures* paragraph with this one, because this film has different scenes:

```text
Disclosures: the paint factory, its suppliers, orders and past promises are example data, and the emails and spreadsheet at the start are made up. Each supplier's order-to-delivery history is real (BPI Challenge 2019). Outgoing email is off on the demo site, so the message to the supplier is added to the Jira request but not emailed. The planner's question is asked from the same demo account. Every app screen and AI answer is real output from the live app. Waits are shortened, and names and addresses are hidden.
```

Also delete the "Buyer's quote" source at the end of the description: this film doesn't show it.
