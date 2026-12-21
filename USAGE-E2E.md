# Arrivals: end-to-end usage

Every step here was done by hand on the **production** install (version 2.14.0, the build judges install) on our demo site, on Mon 21 Dec 2026 between 16:08 and 16:57 UTC, unless a step names another proof. Steps marked **(not re-checked today)** come from the code or from earlier proof and were not repeated in this walk. The sample project there has the key SDL; a new install suggests ARR. Sample dates are relative to the day you set it up, so yours will differ. Text in quotes is what the screen or Jira said. "You" is the buyer.

Contents: [1 Who and what for](#1-who-uses-it-and-what-for) · [2 Install](#2-install) · [3 Screens and actions](#3-every-screen-and-action-in-the-order-you-meet-them) · [4 Rovo agent](#4-the-rovo-agent) · [5 MCP](#5-mcp) · [6 Without anyone clicking](#6-what-happens-without-anyone-clicking) · [7 Reset and demo data](#7-reset-and-demo-data) · [8 Limits](#8-limits-and-known-gaps) · [9 Troubleshooting](#9-troubleshooting)

## 1. Who uses it and what for

**Buyers** at manufacturers use Arrivals in Jira Service Management to get delivery dates from suppliers: it asks each supplier, reads the reply, weighs every promise against that supplier's record, and hands the buyer only the purchase orders (POs) that will miss the date they are needed.
**Planners** and anyone else on the team ask the Rovo agent, or their own AI client through MCP, what is late or arriving, without asking the buyer.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 250}}}%%
flowchart TD
    report["You paste your open-PO report into Arrivals"]
    ask["Arrivals emails each supplier for dates, as you, in the PO's request"]
    reply["The supplier answers in their own words, by email or in the portal"]
    read["Arrivals reads the answer, quotes it, and weighs each promise against that supplier's record"]
    follow["On track: Arrivals keeps following up, with reminders and a re-check before the date"]
    you["Will miss the date it is needed, or unclear: the PO lands in your Assigned to me queue, with the reason"]
    decide["You decide: ask to expedite, accept the new date, or handle it yourself"]
    planner["Planners ask Rovo, or their own AI through MCP, what is late"]
    report --> ask --> reply --> read
    read --> follow
    read --> you --> decide
    follow -. "next check" .-> ask
    read -.-> planner

    classDef app fill:#E9F2FF,stroke:#0C66E4,color:#172B4D
    classDef person fill:#FFF7D6,stroke:#B38600,color:#172B4D
    class ask,read,follow,you app
    class report,reply,decide,planner person
```

*Blue: what Arrivals does. Yellow: what people do.*

## 2. Install

### The judge path

1. Open the **installation link** on the Devpost page ("Try it out"). It is also step 1 of [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md). It installs the production build.
   - The link isn't in this repo yet. The app owner makes it once in the Forge developer console: **Arrivals - supplier deliveries › Distribution › Edit › Sharing**, fill in the app details, choose **Jira**, copy the installation link ([submission/SUBMIT-PACK.md](submission/SUBMIT-PACK.md) §5).
2. Choose your site and approve. Arrivals asks to:
   - read and write Jira work and service requests (it comments, assigns and moves PO requests);
   - read users (to name the buyer and the person who asked);
   - manage service-desk customers (each supplier's contact is a customer);
   - manage Jira configuration and request types (setup creates the project and its request type);
   - use app storage (supplier records).
   "Allow impersonation" lets Arrivals write to a supplier **as the buyer**, with a line saying Arrivals sent it.

### What your site needs

- **Jira Cloud with Jira Service Management**, and you are a Jira admin: setup creates a service project and puts you on its service team.
- **Rovo enabled on the site**: the Arrivals agent and the MCP tools are Rovo modules (`rovo:agent`, `rovo:mcp` in [app/manifest.yml](app/manifest.yml)).
- Optional: **outgoing mail** on (Jira settings › System › Outgoing mail), only if you want real emails to reach supplier inboxes. On our demo site it is off, and everything below still works.
- Optional: an **MCP client** (Claude, Cursor, VS Code, or the MCP Inspector) for section 5.

### First-run setup

**Jira settings** (gear, top right) › **Apps** › **Arrivals setup** in the left menu. A new install shows two cards.

![Arrivals setup on a new install: Try it with a sample project (key ARR), an optional switch to send the sample supplier emails to your own inbox, and Set up sample project](submission/devpost/gallery-5-setup.png)

- **Try it with a sample project**: keep the key **ARR** (or type another unused key). Optionally switch on **Send the sample supplier emails to my inbox (as plus-addresses of my email)**. Click **Set up sample project**. A progress bar shows "Adding six suppliers with their real receipt history…" and then "Creating purchase orders… 4 of 14" up to 14 of 14. A fresh install on our site finished setup in about 50 s ([proof/golden-journey.txt](proof/golden-journey.txt) §1).
- **Use one of your service projects**: choose the project, then **Use this project**. Arrivals adds its request type to that project and puts you on the service team. Nothing else changes; you then bring in POs with the open-PO report (section 3.9).

What the sample setup creates, checked on the demo site:

| In Jira | What |
|---|---|
| Service project **Supplier deliveries** | Template: external service desk. You are its lead and on the **Service Desk Team** role, so JSM treats your messages as an agent's. |
| Request type **Delivery follow-up** | One request per PO. The **Arrivals** panel shows only on these requests. |
| 6 **organizations** with a **customer** each | Hollis Can Co., Northgate Labels, Pacific Pail, Brenner Minerals, Valmont Polymers, Iris Colour, each with one contact (for example Tom Reyes at Hollis). |
| 14 **requests**, one per open PO | At different stages: asked with no reply yet, promised, late, a question from the supplier, two reminders without a reply, one fully received. A request waiting for the supplier is in **Waiting for customer**, the received one is **Resolved**, the rest **Waiting for support**. |
| Each supplier's **record** (app storage) | Real order-to-receipt history from the BPI Challenge 2019 purchasing log, plus invented past promises. |

When it finishes, the page says **"Arrivals is running on ARR"** (SDL on our site). Section 3.10 shows what the page holds from then on.

### Switch on the MCP tools (one step per installation)

A site admin does this once, in **admin.atlassian.com**: **Apps › Sites › (your site) › Connected apps › Arrivals - supplier deliveries › View app details**. Under **Tools**, "Expose tools to MCP-compatible apps" says **Disabled**: click **Enable tools**, then **Enable** in the dialog. It then says **Enabled**.

New deploys keep the switch on. **Reinstalling the app turns it off again.** On our demo site it is on: the production install lists its tools (section 5).

## 3. Every screen and action, in the order you meet them

The PO used throughout is the sample's main one: **PO 4500018342 · Hollis Can Co.**, 4,000 tins (line 10) and 4,000 lids (line 20) needed **Mon 4 Jan** for filling run FR-2201. Tom Reyes is Hollis's contact.

### 3.1 The Arrivals list

Open the **Supplier deliveries** project. In its sidebar under **Queues**, click **Arrivals**.

![The Arrivals list: Needs you (4), At risk (7), All open (16), with one sentence per PO saying why it needs the buyer](submission/devpost/gallery-3-list.png)

- A sentence at the top: "<n> POs need you. Arrivals is following up <n> POs with suppliers. <n> open lines are late or at risk."
- Four tabs: **Needs you (N)**, **At risk (N)**, **All open (N)**, **All**.
  - **Needs you** has one row per PO that needs a decision: **PO**, **What needs you** (one sentence), **Needed**, **Expected**, **Status**. On a fresh sample this is 3 POs (proof §6, the 12:29 UTC restart); the first hourly run in working hours adds a fourth (PO 4500018371, Iris Colour, 2 working days late).
  - The other tabs have one row per line: **PO** (and line), **Supplier**, **Material** (with quantity), **Needed**, **Promised**, **Expected**, **Status**, **With** (Arrivals, the person handling it, or a **Needs you** lozenge).
- The footnote explains the dates: "Needed: the date the line must be at your dock. Promised: the supplier's own words, as a dock date. Expected: the promise adjusted by how this supplier has kept past promises, or their usual lead time when there's no promise yet."
- **Update from open-PO report** brings in your POs (3.9). **Refresh** reloads.
- Click a PO number to open its request.

The page lives in every service project's sidebar, because JSM lists app pages everywhere. In a project Arrivals doesn't run in, it says "Arrivals follows up purchase orders in Supplier deliveries" and links there.

### 3.2 A PO request and its Arrivals panel

The request is an ordinary JSM request: the supplier's contact is the customer, the description lists the lines, and a last paragraph says which data is invented. In the right column, the **Arrivals** panel shows:

- **Collapsed**: the date people ask about ("Expected Fri 8 Jan", "No date yet", "All received") and a lozenge: **Needs you**, **N working days late**, **No date, at risk**, **At risk**, **Waiting for reply**, **Not asked yet**, **On track** or **Received**.
- **Open**:
  - the lozenge and a headline ("Expected Mon 28 Dec · needed Thu 7 Jan"), with how much time is left or how late;
  - a box saying **who is handling the PO** and what happens next, with the buttons that make sense now;
  - each line with **Needed**, **Promised** and **Expected**, the supplier's own words with who said them and how, and why Expected is that date;
  - **Add supplier update** and **Mark received**;
  - the supplier's record ("Kept 3 of their last 9 promises; at the median their promises run 3 days late") and where the history comes from;
  - **Activity**, the log, where each recorded statement has **Undo**.

![A PO request with the Arrivals panel: Arrivals is handling this PO, waiting for the supplier's reply, with Ask now and I'll handle it, and the line's needed, promised and expected dates](submission/usage/po-arrivals-handling.png)

On the main PO, before anything happens, the panel said **"Arrivals is handling this PO"**, waiting for Tom's reply, and the request was in **Waiting for customer**. The PO's summary: "Line 10 could miss Mon 4 Jan: expected Mon 4 Jan, possibly Fri 15 Jan".

### 3.3 A supplier phones: Add supplier update

When a supplier answers by email or in the portal, Arrivals reads it by itself (section 6). When they phone or text, you add it:

1. Click **Add supplier update**. The dialog says: "Type or paste what Tom Reyes told you. Arrivals reads it like an emailed reply and confirms it to the supplier in writing."
2. **How did they tell you?** is **Phone call** (also: Email to me, Text or chat message, In person). Under **What they said**, paste:
   > we can ship 2000 tins thu, rest the week after – waiting on coil
3. Click **Add** (it says "Reading…" while it works). On production the reading took 3.4 s (2,254 tokens in, 481 out); the dialog closed about 11 s after the click.

What happened, checked over REST and on screen:
- Line 10 split in two: "2,000 pcs ships Thu 24 Dec; 2,000 pcs ships in the week of Mon 28 Dec", each half with Tom's words. The second half is expected **Fri 8 Jan**, after the need date: "At the median their promises run 3 days late (6 of the last 9 were late), so expect Fri 8 Jan."
- Three comments on the request:
  - internal: "*Reply from Tom Reyes by phone* (added by <you>)" with his words;
  - public, from you to Tom: "Thanks Tom, noted for PO 4500018342: Line 10 … 2,000 pcs ships Thu 24 Dec; 2,000 pcs ships in the week of Mon 28 Dec. Do you also have a date we can plan with for: Line 20 …" (the lids he didn't mention);
  - internal **Needs you** note from Arrivals: "Line 10 is expected after the need date: Fri 8 Jan vs Mon 4 Jan (4 working days late). Hollis Can Co. said: "rest the week after". Arrivals wrote back to confirm what was noted and asked for a date for line 20. The late date is your call."
- The request was **assigned to you** (so it is also in JSM's **Assigned to me** queue) and stayed in **Waiting for customer**: the supplier has the ball.

### 3.4 The hand-off: three choices

![The panel after Tom's reply: Needs you, expected Fri 8 Jan against a need date of Mon 4 Jan, Tom's words, and Ask to expedite, Accept the new date, I'll handle it](submission/devpost/gallery-1-hand-off.png)

The panel now says **Needs you** with the reason and Tom's quote, and offers:

- **Ask to expedite**: opens "Ask Hollis Can Co. to expedite" with a draft you can edit: "Hi Tom, We need 4,000 pcs 5 L open-top tin, lacquered at our dock by Mon 4 Jan for Filling run FR-2201 (Interior Matt White). Your current date gets it here Fri 8 Jan, which is too late for us. Could you ship part of it earlier, or expedite? Thanks, <your first name>". The dialog says it "goes to Tom Reyes from you, in the request thread … Arrivals then leaves this PO to you and keeps recording what they reply." **Send** posts it as your public reply; the PO becomes yours (log: "<you> asked Hollis Can Co. to expedite").
- **Accept the new date**: the late date becomes the plan and Arrivals carries on.
- **I'll handle it**: the PO becomes yours without writing anything.

Further down, each date says why:

![Why each half of line 10 is expected when it is, line 20 with no date yet, and Hollis's record](submission/devpost/gallery-2-why.png)

### 3.5 While the PO is yours

The panel says **"You're handling this PO. Arrivals records what the supplier says but sends nothing until you hand it back."** with **Hand back to Arrivals**. The hourly run leaves it alone (its log says "You are handling this PO").

Tom calls back. **Add supplier update** again, **Phone call**:
> good news, coil came in early, all 4000 tins and the lids ship tomorrow

Result on production (reading 2.7 s, 2,357 tokens in, 377 out):
- The panel showed "Recorded. Line 10: ships Tue 22 Dec. Line 20: ships Tue 22 Dec." and **On track**: "Expected Mon 28 Dec · needed Mon 4 Jan. All 2 open lines are expected in time."
- Only your internal phone note was added. **Nothing went to Tom**, because the PO is yours.

### 3.6 Hand back, Ask now, I'll handle it

- **Hand back to Arrivals**: the PO is unassigned and back with Arrivals. The panel said "Arrivals is handling this PO. Already wrote to Hollis Can Co. today; next step tomorrow. Next check Tue 22 Dec." with **Ask now** and **I'll handle it**.
- **Ask now** (shown while Arrivals handles the PO): writes to the supplier immediately instead of waiting for the hourly run. It asks for dates for lines without a date, or sends a "still on track?" check when every line has one. It works only for the buyer or someone on the project's service team; anyone else gets "Only the buyer or someone on the SDL service team can write to a supplier. Ask <buyer> instead." A question goes out from the person who clicked, and the request moves to **Waiting for customer**. Checked by hand on production at 12:01 UTC ([proof/golden-journey.txt](proof/golden-journey.txt) §6).
- **I'll handle it**: as in 3.4.

### 3.7 Taking over by writing to the supplier yourself

Reply to the supplier in the request (**Reply to customer**), as you would without Arrivals. Within seconds Arrivals steps back: the PO is assigned to you, the log says "<you> wrote to the supplier, so Arrivals stepped back", and the panel says you're handling it. **Hand back to Arrivals** resumes. Checked by hand on production at 12:02–12:05 UTC (proof §6). Internal comments don't count: only a public reply does.

![After the buyer replied to the supplier in the request: You're handling this PO, Arrivals records what the supplier says but sends nothing until you hand it back, and Hand back to Arrivals](submission/usage/po-you-handle.png)

### 3.8 Mark received, and Undo

- **Mark received** opens a dialog: **Line**, **Quantity received (leave empty for all of it)**, **Received on (leave empty for today)**. "Each receipt teaches Arrivals how this supplier keeps promises." When every line is received, the request is resolved.
- Every recorded statement in **Activity** has **Undo**, which also removes what a receipt added to the supplier's record.

### 3.9 Update from open-PO report

On the Arrivals list, **Update from open-PO report**:

1. Paste rows copied from Excel, or **Upload a CSV** (CSV or tab-separated, with a header row). SAP ME2N column names work as they are; so do generic ones (PO, item, supplier, description, quantity, delivery date, plus unit, open quantity, order date, confirmed date and supplier email). On a sample project, **Use a sample report** fills in a report.
2. **Preview changes**. Nothing changes yet. The preview counts the POs in the report, new POs and new suppliers, changes to tracked POs (need dates, quantities, receipts) and tracked POs missing from the report, and says how it read the dates. **(Not re-checked today.)**
3. **Apply**. A progress bar, then "Done" with the number of updates made. **(Not re-checked today.)**
4. **Close**. The list reloads. New POs become requests, and Arrivals asks their suppliers for dates in its next working-hours run, one email per PO.

A PO that is missing from the report can be marked received ("A PO usually leaves the open-PO report when it has been delivered in full."). A new supplier needs a supplier email column.

### 3.10 Arrivals setup, once it is running

After setup, **Arrivals setup** shows **(as the code renders it; the page was last opened on production at 16:58 UTC for the reset)**:
- "Arrivals is running on SDL", and where buyers find the list. A warning if the buyer isn't on the service team.
- **How Arrivals writes to suppliers**: as the buyer with a line saying Arrivals sent it (default), or as the Arrivals app; a switch for confirming dates back to the supplier after each reply; the rules ("Working days only, 8:00–17:00 <time zone>. At most one email per PO per day. Reminders after 2 working days; the buyer is told after 2 reminders. Re-checks 3 working days before the promised date (7 for suppliers who are often late)."); and **Run Arrivals now**.
- **Suppliers**: each supplier's usual order-to-receipt time, promises kept, a **Keeps promises** or **Often late** lozenge, and where the data comes from.
- **Sample project**: **Start the sample again** (section 7).
- A usage line: "Replies read today: <n> (<n> tokens)".

### 3.11 Finding POs with JQL

Each PO's record is an issue property indexed for JQL. On the demo site at 16:20 UTC:

| JQL | Result |
|---|---|
| `project = SDL AND arrivalsRisk = late` | 3 POs |
| `project = SDL AND arrivalsRisk in (late, atRisk)` | 4 POs |
| `project = SDL AND arrivalsNeedsYou = "true"` (with quotes) | 4 POs |
| `project = SDL AND arrivalsSupplier = "Hollis Can Co."` | 3 POs |
| `project = SDL AND arrivalsPO = "4500018342"` | 1 PO |
| `project = SDL AND arrivalsNeed <= "2026-12-31"` | 5 POs |

Also indexed: `arrivalsExpected` and `arrivalsLineNeed` (dates) and `arrivalsMode` (`auto` or `buyer`).

## 4. The Rovo agent

Open Rovo (**Ask Rovo**, top bar) › the agent list › search **Arrivals** › **Arrivals**. Its conversation starters:
- "What's late or at risk for the next 10 working days?"
- "What's arriving this week?"
- "How reliable is Hollis Can Co.?"
- "Hollis just called: the rest of PO 4500018342 ships Monday"

Prompts that work, with Rovo's answers on the production install:

- **"How reliable is Hollis Can Co.?"** (today 16:37 UTC; Rovo called `supplier-record`):
  > Hollis Can Co. is generally unreliable, keeping only 33% of their delivery promises.
  > Promise Record: Kept 3 of their last 9 promises; at the median, their promises run 3 days late.
  > Lead Time: They usually deliver 36 days after the order (most orders arrive within 22–49 days, based on the last 200 orders).
  > Transit: Typical transit time is 2 days.

  It offered follow-ups: "Why are they usually late?", "How does that compare to others?", "Can you suggest safer suppliers?".
- **"Will the tins for filling run FR-2201 make it?"** (production, 08:13 UTC the same day, [proof/rovo-agent.txt](proof/rovo-agent.txt); Rovo called `late-lines`). Asked after Tom's first reply, it answered "No, the tins for filling run FR-2201 are expected to be late by 4 working days", then each line with needed and expected dates and Tom's words ("we can ship 2000 tins thu, rest the week after"). Ask it from the Arrivals list or a PO page.
- **"Hollis just called: the rest of PO 4500018342 ships Monday"** (a write; today 16:54 UTC). Rovo answered with its own **Please review** card: "Log a supplier update · What the supplier said: the rest of PO 4500018342 ships Monday · How they said it: phone · PO number or request key: 4500018342", with **Confirm selected** and **Cancel**. Nothing runs before you confirm. **We stopped at the card today (not confirmed on production).** The confirmed write ran on the development build ([proof/rovo-agent.txt](proof/rovo-agent.txt) §4), and the same action ran on production through MCP ([proof/mcp.txt](proof/mcp.txt)).
- Rovo reads the page you are on: asked from SDL-102, the question carried "Referencing SDL-102: PO 4500018342 · Hollis Can Co.".

What it can do: the same six actions as the MCP tools (section 5). Four only read. Two change something, and **Rovo shows its own "Please review" card before either runs**; nothing happens until you click **Confirm selected**:
- **Log a supplier update** (`log-supplier-update`): runs the words through the same reading as a supplier's email, then records, reads back or hands off as in 3.3. The internal note says "added by <you> via an AI assistant".
- **Ask the supplier now** (`ask-supplier-now`): as **Ask now** in 3.6, with the same rule (buyer or service team only). It writes from you, and the log names you.

## 5. MCP

- **Endpoint** (Streamable HTTP, OAuth sign-in to your Atlassian site): `https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`
- Claude Code: `claude mcp add --transport http arrivals https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`. The MCP Inspector: transport **Streamable HTTP**, the URL, **Connect**. Atlassian's consent page opens: pick your site, **Accept**. Your site is listed only after the switch in section 2 is on.
- **Tools** (production names, from `tools/list` on the production install, [proof/mcp.txt](proof/mcp.txt) §A, and listed again before this walk):

| Tool | Inputs | Changes anything? |
|---|---|---|
| `late-lines` | `withinWorkingDays`, `supplier`, `material` (all optional) | No |
| `po-status` | `po` (PO number or request key) | No |
| `supplier-record` | `supplier` | No |
| `arriving` | `from`, `to` (ISO dates, optional) | No |
| `log-supplier-update` | `po`, `text`, `how` | Yes: records what the supplier said |
| `ask-supplier-now` | `po` | Yes: writes to the supplier now (buyer or service team only) |

Tools run with your own Jira permissions.

**Example** on the production install, earlier the same day (08:14 UTC, [proof/mcp.txt](proof/mcp.txt) §A; **not re-run today**). Question: "Which PO lines are late or at risk in the next 10 working days?" The client called `late-lines` with `{"withinWorkingDays": 10}` and got 6 lines (`isError=false`, today 2026-12-21). The first:

```
SDL-69  PO 4500018345  Valmont Polymers  line 10
needed Mon 28 Dec, expected Mon 4 Jan, "late by 4 working days"
supplierSaid: ["Six IBCs on site", "the balance the week after"]
handledBy: "buyer (needs a decision: Line 10 is expected after the need date: the last 4,000 kg arrives after the batches start)"
```

`po-status` with `{"po": "4500018342"}` returned the main PO with "Line 10 expected Fri 8 Jan, needed Mon 4 Jan (4 working days late)" and Tom's words.

## 6. What happens without anyone clicking

**The comment trigger** (`avi:jira:commented:issue`, filtered to requests that carry an Arrivals PO, `ignoreSelf: true`):
- A public comment from the supplier's side (a customer, or the PO's contact), by email or in the portal, is read by Forge LLM like the phone note in 3.3: dates recorded, a read-back, and a hand-off if a line will miss its date or the reply asks something.
- A public reply from someone on the team is you taking the PO over (3.7).
- Internal comments are ignored.
- **ignoreSelf**: comments Arrivals writes itself don't start the trigger. Nothing Arrivals does needs them to: setup, Ask now, expedite, and updates added in the panel, Rovo or MCP run their next step directly. Checked by hand on production: sample setup and Start the sample again created SDL-88 to SDL-101 with no trigger run; Ask now posted as the buyer with no trigger run; a public reply the buyer typed afterwards on that same request was processed within seconds ("comment … authorType atlassian") and took the PO over ([proof/golden-journey.txt](proof/golden-journey.txt) §6).

**The hourly run** (scheduled trigger, every hour; on our site it fires at about 14 minutes past):
- Only on working days between 8:00 and 17:00 in the buyer's time zone (America/New_York on our site). Outside those hours it logs "hourly: outside working hours" and does nothing (seen at 12:14 UTC, 7:14 in New York).
- In hours, it queues one step per open PO on an async queue (16:14 UTC today: "hourly: queued 13", the 14th was received). Each step decides one of: ask for dates; a reminder after 2 working days without a reply; hand the PO to the buyer after 2 reminders; a "still on track?" check before the promised date (3 working days ahead for suppliers who keep promises, 7 for those who don't); or nothing. At 13:14 UTC today it sent two first asks (SDL-106, SDL-115), two re-checks (SDL-103, SDL-105) and handed SDL-113 to the buyer ("Line 10 is expected after the need date…"). At 16:14 every step was "none" with its reason, for example "Waiting for Northgate Labels' reply" or "Next check Wed 23 Dec".
- At most one email per PO per day; a PO you are handling is skipped.
- **Run Arrivals now** on the setup page queues the same steps immediately.

**JSM's own rules** still apply: a question to the supplier moves the request to **Waiting for customer**; a reply from the supplier moves it to **Waiting for support**. Read-backs and "still on track?" checks need no answer, so they come from the Arrivals app and leave the status alone.

There are **no workflow validators or conditions**: Arrivals never blocks a transition.

```mermaid
sequenceDiagram
    autonumber
    participant S as Supplier
    participant R as JSM request
    participant T as Comment trigger
    participant L as Forge LLM
    participant E as Arrivals engine
    participant B as Buyer
    S->>R: Replies by email, in their own words
    R->>T: Comment event, public and by the customer
    T->>L: The new text, the PO lines and today's date
    L-->>T: Statements, each with a verbatim quote
    T->>E: Code drops any quote not in the text and checks dates, lines and quantities
    E->>R: Updates each line's promise and Expected date, logged with Undo
    E->>R: Read-back saying what was noted, from Arrivals (or as the buyer when it also asks about open lines)
    alt A line now misses its need date, or the reply asks a question
        E->>R: Assigns the PO to the buyer with an internal note and the quote
        R->>B: The PO appears in Assigned to me
    else Everything still fits
        E->>E: Schedules the next check from the supplier's record
    end
```

## 7. Reset and demo data

**Start the sample again** (Arrivals setup › Sample project) puts all 14 sample POs back as they were, with dates moved to today. On production it took 1 min 36 s (12:29:02–12:30:38 UTC, [proof/golden-journey.txt](proof/golden-journey.txt) §6). We ran it again by hand at the end of this walk: 16:55:58–16:57:02 UTC (64 s; "Removing the sample requests…", "Adding six suppliers with their real receipt history…", "Creating purchase orders… 4 of 14" to 12 of 14, then "Arrivals is running on SDL"). It recreated SDL-116 to SDL-129; the main PO is SDL-116 in **Waiting for customer**, and the received PO is **Resolved**. The demo site is back at its starting state.

What it touches:
- **Deletes** every request whose PO is marked as sample: the 14 from setup, and POs added by a sample open-PO report. Requests you created yourself, or POs from your own report, stay.
- **Recreates** the 14 sample POs as new requests (new keys) in their starting statuses.
- **Resets** the six sample suppliers' records to their real BPI history plus the sample promises, so whatever they learned from your receipts is forgotten. A supplier that only a sample report added is forgotten too.
- **Makes sure** the buyer is on the service team.
- **Keeps** your settings (send as, read-back), the project, the request type, the organizations and their contacts.

After the 12:29 UTC reset on production (statuses over REST, proof §6):
- PO 4500018342 (the main PO, asked, no reply yet): **Waiting for customer**.
- PO 4500018402 (two reminders, no reply): **Waiting for customer**, assigned to the buyer (Needs you).
- Two POs whose follow-up question is unanswered: **Waiting for customer**.
- The fully received PO: **Resolved**.
- The other 9: **Waiting for support**; two of them assigned to the buyer (Needs you).
- So **Needs you (3)** on the list, until the first hourly run in working hours adds PO 4500018371.

To remove everything: uninstall the app (Jira settings › Apps › Manage apps), then delete the **Supplier deliveries** project.

## 8. Limits and known gaps

- **Forge LLM budget.** Forge gives each app about $1 of AI reading per hour, **shared by every installation and environment of the app**. One reading costs about a cent (today on production: 2,254–2,357 tokens in, 377–481 out). A full judge run makes 3 readings (Tom's reply, the good news, the Rovo write), 5 with the optional MCP write and a real email. About 20 full runs fit in one clock hour. If the budget runs out, the reply isn't read: the panel says "Arrivals' hourly limit for AI reading was reached, so this reply wasn't read…", nothing is guessed, and the call isn't retried.
- **Dates are relative to the setup day.** The sample's need dates, promises and history move with the day you run setup or Start the sample again. Screens and numbers here are from Mon 21 Dec 2026; yours will differ.
- **Working hours.** The hourly run writes only on working days, 8:00–17:00 in the buyer's time zone. Panel buttons, Rovo and MCP work at any time.
- **One buyer, one project per installation.** The buyer is whoever ran setup; Arrivals runs in one service project.
- **Real email needs outgoing mail.** On our demo site it is off, so supplier emails aren't delivered there; replies were added as phone notes, through Rovo and MCP, or typed into the request.
- **The model can misread.** 72 of 72 test replies were read correctly ([eval/RESULTS.md](eval/RESULTS.md)), which still allows an error rate of up to about 4%. That is why every reading is read back to the supplier and every change has Undo.
- **Not tested live:** Ask now's refusal for someone outside the buyer and the service team (the demo site has one account); unit tests cover it ([app/test/guards.test.mjs](app/test/guards.test.mjs)). **Not re-checked in this walk:** the open-PO report, Rovo's **Confirm selected** on production, and a fresh MCP call (each is marked where it appears).
- **Screenshots:** the shared browser window on the demo site was minimized during this walk, so the images here are production screenshots taken earlier the same day and the designed gallery cards. The text of every step was read from the live page.
- It doesn't write to your ERP, and the language model never writes to suppliers or decides anything; every email is a fixed template.

## 9. Troubleshooting

1. **The Arrivals panel doesn't show on a request.** It shows only on requests created by Arrivals (sample setup or the open-PO report), which carry its PO record. Other requests and work items have no panel.
2. **Setup says "<name> isn't on the service team in <KEY>".** JSM treats that person's replies as a customer's, so requests don't move to Waiting for customer when Arrivals asks. Add them in **Space settings › Access** with the role **Service Desk Team**, or run **Start the sample again**, which adds the buyer.
3. **Nothing goes out, or a supplier never answers.** Outside working days and 8:00–17:00 in the buyer's time zone, the hourly run waits; use **Ask now**, or **Run Arrivals now** on the setup page. If emails don't arrive at all, check **Jira settings › System › Outgoing mail**.
4. **"Arrivals' hourly limit for AI reading was reached".** The shared Forge LLM budget (section 8) ran out this hour. Add the update again after the next hour starts (UTC), or record the dates yourself.
5. **The MCP client can't find your site, or lists no Arrivals tools.** Switch the tools on (section 2). A reinstall turns the switch off; deploys keep it. Then sign in again from the client.

Also: the **Arrivals** page appears in every service project's sidebar (JSM lists app pages everywhere); in a project Arrivals doesn't run in, it links to the one it does.
