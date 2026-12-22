# Devpost submission text: Arrivals

Paste these fields into the Devpost form. Items marked *(human)* are filled in at submission time.

Devpost does not render Mermaid. Where a diagram appears below, insert the matching PNG from `submission/diagrams/` (`user-flow.png`, `architecture.png`, `reply-sequence.png`) with the editor's image button.

**Image gallery**, in this order. The app images are real frames of the production install on the demo site, cropped to the app; image 2 quotes a real Claude Code run:
1. `submission/screens/po-request.png`: "PO 4500018342 after the supplier's reply: Needs you, expected Fri 8 Jan against a need date of Mon 4 Jan, the supplier's own words, and the buyer's three choices."
2. `submission/devpost/gallery-6-mcp.png`: "A buyer's own AI, Claude Code, asks Arrivals whether a Tuesday promise is good, then asks the supplier for the missing date."
3. `submission/screens/arrivals-list.png`: "The Arrivals list in Jira Service Management opens on the POs that need the buyer, each with one sentence saying why."
4. `submission/screens/panel-why.png`: "Each expected date says how it was reached: the supplier's words, the transit time and how late their promises usually run."
5. `submission/devpost/gallery-4-rovo.png`: "A planner asks the Arrivals agent in Rovo whether the tins for a filling run will make it."
6. `submission/screens/setup-suppliers.png`: "Setup: which suppliers keep their delivery promises."
7. `submission/diagrams/user-flow.png`: "Who does what: blue is Arrivals at work, green is On track, purple is Needs you."
8. `submission/diagrams/architecture.png`: "One Forge app on Jira Service Management, Rovo and the Atlassian MCP server."

- **Project name:** Arrivals
- **Tagline:** Your supplier said Tuesday. Should you believe it?
- **In one line:** Supplier delivery follow-up in Jira Service Management. Arrivals asks suppliers for dates, reads their replies, and checks every promise against how that supplier keeps them.
- **Category:** Apps for Business Teams (purchasing)
- **Bonus prizes:** Best app with Atlassian MCP (lead); Best Agents
- **Video:** *(human: YouTube link)*
- **Install link:** [Install Arrivals (production)](https://developer.atlassian.com/console/install/466b780c-f181-4d16-aac3-b908ce477dc6?signature=AYABeA7j%2BFFA%2FaI9BByI1DL5kKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMHn%2BfV%2BHZwpchyb6BK5G2r%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6ehSi5jA%2B4He0QfmIi3aacCKKOOxZ53rqUS67UbGhSEJot8BTzH9AsapmCmskTQY8FYY4K0WZwifVbRzPsH3VAuY%3D&product=jira)
- **Repository:** *(human: link, if published)*

---

## Inspiration

At a mid-size manufacturer, a buyer owns a few hundred open order lines with dozens of suppliers. One buyer describes "more than 60 suppliers across 1,200 part numbers". Their week goes like this:
1. Export the open-PO report from the ERP.
2. Email each supplier for a date, and chase the ones who don't answer.
3. Re-type the answers into a spreadsheet.
4. Check again before each date.
5. Answer "where is my stuff?" from planners all day.

Buyers describe it in their own words:
- "Worst part of buying are the emails. I get about 100 emails a day."
- "PO goes out, supplier confirms, then the ship date moves. Then moves again."
- "You cannot measure supplier lead times since every PO is now arriving 'on time' because we're forced to update the due date." Overwriting the date erases the evidence that this supplier always slips.
- An Epicor user: "It almost seems like there ought to be three dates", ending with "the date we actually expect to unload on our dock".

The data agrees. In the BPI Challenge 2019 purchasing log of a multinational paint and coatings company (CC BY 4.0), only **24.1%** of 120,128 goods order lines from 2018 ever had a supplier's order confirmation recorded. Three in four never got one in the system.

Suppliers won't log in to yet another portal ("getting people to use another portal is challenging", a SourceDay review). So the chasing stays in email, and it stays manual. We wanted the follow-up done where a service team already works, in plain email the supplier simply answers, with the buyer pulled in only when a person has to decide.

Purchasing is a business team: buyers sit in finance or operations, and every company that buys physical goods chases suppliers. Our worked example is a paint plant. Companies that already run Jira Service Management for IT or facilities can give purchasing its own service project in a minute, and suppliers need nothing new.

## What it does

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Arial","background":"#FFFFFF","primaryColor":"#FFFFFF","primaryTextColor":"#292A2E","primaryBorderColor":"#7D818A","secondaryColor":"#E9F2FE","secondaryTextColor":"#292A2E","secondaryBorderColor":"#357DE8","tertiaryColor":"#F8F8F8","tertiaryTextColor":"#292A2E","tertiaryBorderColor":"#DDDEDD","lineColor":"#7D818A","textColor":"#292A2E","edgeLabelBackground":"#FFFFFF","titleColor":"#505258","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEDD","actorBkg":"#E9F2FE","actorBorder":"#357DE8","actorTextColor":"#292A2E","actorLineColor":"#7D818A","signalColor":"#7D818A","signalTextColor":"#6B6E76","sequenceNumberColor":"#FFFFFF","useGradient":false,"dropShadow":"none","labelBoxBkgColor":"#FFFFFF","labelBoxBorderColor":"#7D818A","labelTextColor":"#292A2E","loopTextColor":"#6B6E76","fontSize":"16px"},"flowchart":{"wrappingWidth":250}}}%%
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

    classDef app fill:#E9F2FE,stroke:#357DE8,color:#292A2E,rx:6,ry:6
    class ask,read app
    classDef needsYou fill:#F8EEFE,stroke:#AF59E1,color:#292A2E,rx:6,ry:6
    class you,decide needsYou
    classDef onTrack fill:#EFFFD6,stroke:#6A9A23,color:#292A2E,rx:6,ry:6
    class follow onTrack
    classDef plain fill:#FFFFFF,stroke:#7D818A,color:#292A2E,rx:6,ry:6
    class report,reply,planner plain
```

Arrivals runs inside Jira Service Management. Each purchase order is one request. Each supplier is a JSM organization, with its contacts as customers, and the email thread is the record. Every line keeps three dates:
- **Needed:** when it must be at your dock.
- **Promised:** the supplier's own words.
- **Expected:** the promise converted to a dock date, then moved by how this supplier kept past promises.

**One PO, start to finish** (the sample paint plant; every step below was run on the production build). The dates are from a run on 21 Dec 2026. The sample is built relative to the day you set it up, so your dates will differ.
1. PO 4500018342 orders 4,000 5-litre tins and 4,000 lids from Hollis Can Co. for filling run FR-2201, needed Mon 4 Jan. The sample starts part-way through: Arrivals asked Tom at Hollis for dates the day before, and the panel says it is waiting for his reply.
2. Tom answers: *"we can ship 2000 tins thu, rest the week after – waiting on coil"*. Within seconds, line 10 splits in two, each half with Tom's words quoted.
3. Hollis has kept 3 of their last 9 promises. At the median their promises run 3 days late, so the second half is expected **Fri 8 Jan**, four working days after the run.
4. Arrivals writes back to Tom with what it noted ("reply if that's not right") and asks about the lids he didn't mention.
5. It assigns the PO to the buyer, with an internal note that quotes Tom. The PO shows up in JSM's own **Assigned to me** queue.
6. The buyer presses **Ask to expedite**, edits the draft and sends it. Tom answers: *"good news, coil came in early, all 4000 tins and the lids ship tomorrow"*. Both lines are back before the need date, the buyer hands the PO back, and Arrivals carries on.
7. Meanwhile a planner asks the **Arrivals** agent in Rovo: "Will the tins for filling run FR-2201 make it?" The agent answers with the dates and Tom's words, without asking the buyer.

**Features**
- **Import orders:** paste from Excel or upload a CSV. It reads SAP ME2N or generic column names, and European or US dates. A preview lists new POs and suppliers, changed need dates and quantities, receipts, and POs that dropped off the report, before anything changes.
- **Asks, reminders and re-checks** go out as plain email through JSM, on working days and hours only, at most one per PO per day. Questions go out as the buyer, with a line saying Arrivals sent them, and move the request to Waiting for customer. Read-backs and "still on track?" checks need no answer, so they come from Arrivals itself.
- **Risk-based re-checks.** A "still on track?" email goes 3 working days before the promised date to suppliers who keep their promises, and 7 days before to those who don't. Reliable suppliers get fewer emails.
- **Hand-off only when a person must decide:**
  - a line will now miss its need date;
  - the reply asks a question or proposes a change;
  - the supplier is silent after 2 reminders.
- **Take over at any time.** If the buyer replies to the supplier in the thread, Arrivals notices and steps back. **Hand back to Arrivals** resumes. Every recorded change has **Undo**.
- **The Arrivals list** (a JSM queue page) replaces the buyer's spreadsheet: counts of what needs you, a delivery timeline of needed against expected dates, and tables behind them. **The Arrivals panel** on each request answers "when will it really arrive?", and each date says why.
- **Mark received** adds the delivery to the supplier's record, so every receipt sharpens the next forecast.
- **The Rovo agent and the MCP tools** share seven actions. Five answer questions: whether to believe a promise, what's late, what's arriving, one PO's status, a supplier's record. Two write: log a supplier's phone call, and ask the supplier now (only the buyer or their service team, and it goes out from the person who asked).
- **Setup in about a minute** from one admin page: a sample paint plant with 6 suppliers and 14 POs at different stages, or your own service project.

## How we built it (technology requirement)

Arrivals is one Forge app (Node.js 24, UI Kit) on Jira Service Management, Jira, Rovo and the Atlassian MCP server.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Arial","background":"#FFFFFF","primaryColor":"#FFFFFF","primaryTextColor":"#292A2E","primaryBorderColor":"#7D818A","secondaryColor":"#E9F2FE","secondaryTextColor":"#292A2E","secondaryBorderColor":"#357DE8","tertiaryColor":"#F8F8F8","tertiaryTextColor":"#292A2E","tertiaryBorderColor":"#DDDEDD","lineColor":"#7D818A","textColor":"#292A2E","edgeLabelBackground":"#FFFFFF","titleColor":"#505258","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEDD","actorBkg":"#E9F2FE","actorBorder":"#357DE8","actorTextColor":"#292A2E","actorLineColor":"#7D818A","signalColor":"#7D818A","signalTextColor":"#6B6E76","sequenceNumberColor":"#FFFFFF","useGradient":false,"dropShadow":"none","labelBoxBkgColor":"#FFFFFF","labelBoxBorderColor":"#7D818A","labelTextColor":"#292A2E","loopTextColor":"#6B6E76","fontSize":"16px"},"flowchart":{"wrappingWidth":210,"rankSpacing":70,"nodeSpacing":30}}}%%
flowchart LR
    subgraph outside["People and outside parties"]
        direction TB
        erp["Open-PO report from the ERP"]
        buyer["Buyer"]
        supplier["Supplier contact"]
        planner["Planner, in Rovo or an MCP client such as Claude"]
    end
    subgraph jsm["Atlassian cloud: Jira Service Management and Rovo"]
        direction TB
        screens["Arrivals list, Arrivals panel and setup page, in Jira"]
        mine["Assigned to me queue, Supplier reply SLA"]
        req["One request per PO, email and portal. Supplier = customer and organization"]
        rovo["Rovo chat, or the Atlassian MCP server"]
    end
    subgraph forge["Forge app Arrivals"]
        direction TB
        resolvers["UI Kit resolvers"]
        triggers["Comment trigger, hourly scheduled trigger, async queue"]
        llm["Forge LLM, Claude Sonnet: reads replies, quotes checked by code"]
        engine["Engine: expected dates, rules, fixed email templates"]
        store["Issue property arrivals for JQL, Forge storage for supplier records"]
        actions["Rovo agent and MCP server: the same 7 actions"]
    end
    erp -- "paste, preview, apply" --> screens
    buyer -- "decides" --> screens
    mine -- "their POs" --> buyer
    supplier <-- "email" --> req
    planner -- "asks" --> rovo
    screens --> resolvers --> engine
    req -- "new comment" --> triggers --> llm --> engine
    rovo --> actions --> engine
    engine <-- "reads, saves" --> store
    engine -- "asks as the buyer, read-backs from Arrivals" --> req
    engine -- "hand-off: assign and a note" --> mine

    classDef app fill:#E9F2FE,stroke:#357DE8,color:#292A2E,rx:6,ry:6
    class resolvers,triggers,llm,engine,store,actions app
    classDef needsYou fill:#F8EEFE,stroke:#AF59E1,color:#292A2E,rx:6,ry:6
    class mine needsYou
    classDef plain fill:#FFFFFF,stroke:#7D818A,color:#292A2E,rx:6,ry:6
    class buyer,supplier,planner,erp,screens,req,rovo plain
```

**Atlassian platform pieces**
- **Jira Service Management does the plumbing.**
  - Requests, organizations and customers model POs and suppliers.
  - The email channel threads supplier replies onto the request, and the portal shows a supplier all its open POs with no new login.
  - JSM's own statuses (Waiting for customer, Waiting for support) and the project's "comment → status" automation show who has the ball. An SLA, **Supplier reply** (a one-minute setting in the install guide), times every ask natively.
  - The hand-off is a plain assignment, so it lands in **Assigned to me**.
- **Forge modules:**
  - `jira:issueContext`: the panel, shown only on PO requests through a display condition on the `arrivals` issue property;
  - `jiraServiceManagement:queuePage`: the list;
  - `jira:adminPage`: setup;
  - the `avi:jira:commented:issue` trigger, filtered in the manifest to POs, with `ignoreSelf`;
  - an hourly `scheduledTrigger` that queues one agent step per open PO on an async `consumer` queue;
  - Forge LLM;
  - `rovo:agent`, seven `action` modules and `rovo:mcp`.
- **Storage:**
  - Each PO lives in an issue property with eight indexed JQL aliases (`arrivalsRisk`, `arrivalsNeed`, `arrivalsSupplier`, `arrivalsNeedsYou` and more). The list, the hourly run and the actions all use plain JQL.
  - Supplier records and settings live in Forge KVS.
- **Offline user impersonation** (`allowImpersonation`) sends questions as the buyer. Setup puts the buyer on the project's service team, so JSM treats those messages as an agent's.

**Design choices that matter**
- **The language model only reads.** Forge LLM (Claude Sonnet 5.5) must answer through one forced tool call, `record_reply`. Each statement says which line, quantity, ship or dock date or window, and the supplier's exact words. Code keeps a statement only if:
  - its quote appears word for word in the reply;
  - its date agrees with its phrase ("thu" must be a Thursday);
  - it names open lines on the PO;
  - its quantity fits what is still open.

  Anything dropped, any question, any proposed change sends the PO to the buyer instead of a guess. The model never writes to a supplier: every message comes from fixed templates.
- **Expected dates come from the supplier's own record.** The promise is converted to a dock date with the supplier's transit working days and the plant's closed days, then moved by the median slip of that supplier's past promises. With no promise yet, the forecast uses their order-to-receipt history, with the 20th to 80th percentile as the range. Every date carries one sentence saying how it was reached.
- **One engine for every surface.** The panel, the list, the hourly agent run, the Rovo agent and the MCP tools call the same code, and each re-assesses a PO as of today when it reads it.
- **Rules a buyer can read.** One step per PO, in a fixed order:
  1. Late lines go to the buyer.
  2. A missed promised date gets "has it shipped?".
  3. Silence gets a reminder after 2 working days, at most 2.
  4. Undated lines get a question.
  5. Before a promised date comes a "still on track?" check.

  Working hours, one email per PO per day, and nothing while the buyer handles the PO.
- **Failure handling:**
  - a per-PO lock in Forge storage stops the hourly run, a reply and a click from writing over each other;
  - the model gets two attempts per reply, under a daily cap of 400 readings per site; when Forge LLM's hourly quota (shared by every installation) is used up, Arrivals doesn't retry and tells the buyer the reply wasn't read. One reading costs about a cent, and a full judge run makes 3 to 5;
  - a failed reading goes to the buyer with the reason;
  - setup can be re-run and continues where it stopped.

**Measured, not assumed.** The test replies are written, not real supplier emails. An AI agent wrote 48 supplier replies, from our label rules, in 16 styles that buyers describe: terse, ship vs dock, splits, vague, no date, slipped again, forwarded chains, questions, other languages. Afterwards, a different agent, which never saw our prompt or the first set, wrote 24 held-out replies. Both sets ran through the deployed pipeline:

| Model | Correct | Harmful errors | Needless hand-offs | Median latency |
|---|---|---|---|---|
| Claude Sonnet 5.5 (chosen) | 72/72 | 0 | 0 | 1.6 s / 1.9 s |
| Claude Haiku 5.5 | 46/72 | 3 | 21 | 1.3 s / 1.2 s |

72 of 72 means the true error rate is probably below about 4% (rule of three, 95% confidence), not zero. That is why every reading is read back to the supplier and every change can be undone. 50 unit tests cover dates, the expected-date model, the reply checks, the rules, the templates, the report parser, and who may make Arrivals write to a supplier.

**Real data.** The sample plant is a paint maker, the same industry as the BPI 2019 log. Each of the six sample suppliers is backed by one real BPI vendor in the matching material category. Arrivals imports that vendor's real order-to-receipt history, shifted by whole weeks so weekdays stay true. Supplier names, contacts, PO lines and past promises are sample data, and every sample request says so.

The reply path, step by step (insert `diagrams/reply-sequence.png`):

![The reply path, step by step](diagrams/reply-sequence.png)

## Bonus: Best app with Atlassian MCP

**A buyer's own AI asks "can I believe Tuesday?", then asks the supplier.** On 22 Dec 2026 we asked Claude Code, against the production install, whether to believe a supplier's Tuesday. It called `check-promise` and answered: don't plan on Tuesday 29 December, plan for Monday 4 January, because Iris Colour kept 2 of their last 6 promises. It noticed by itself that another line on the PO had no date and offered to ask. Told to ask, it called `ask-supplier-now`: the question went out in the PO's Jira request, from the buyer, and the PO's log names who asked, "via an AI assistant". Told what the supplier said on the phone, it called `log-supplier-update`: Arrivals recorded the words, found the line still 2 working days late, and handed the PO to the buyer in Jira. The conversation, with every tool call, is in `submission/proof/mcp-agent-transcript.md`.

Arrivals' seven actions are MCP tools through `rovo:mcp`, so people get delivery status in the AI client they already use (Claude, Cursor, VS Code), without opening Jira:
- **Five read tools:**
  - `check-promise`: whether to believe a date a supplier gave, the date to plan for, and why. It works before anything is recorded, even for a quote with no PO yet;
  - `late-lines`: what's late or at risk, for the next N working days, a supplier or a material;
  - `arriving`: what's expected at the dock between two dates;
  - `po-status`: one PO, with each line's dates, the supplier's words and who is handling it;
  - `supplier-record`: how a supplier keeps promises, and how long they usually take.
- **`log-supplier-update`:** a buyer's assistant logs a phone call. The words run through the same reading as an emailed reply, and the request labels them "added by <name> via an AI assistant".
- **`ask-supplier-now`:** writes to the supplier now. Only the buyer or someone on the project's service team can use it. The question goes out from that person, never as someone else, and the PO's log says who asked and through what ("Saurabh Gupta via an AI assistant").

Each tool runs with the signed-in person's Jira permissions, so it only sees the POs that person can see.

**Also run for real.** On 21 Dec 2026, a second outside MCP client signed in to the demo site with OAuth 2.1 (`apps/tools/mcp-client`, built on the MCP TypeScript SDK) and used the production endpoint:
- `tools/list` returned the tools (six then; `check-promise` was added on 22 Dec).
- `late-lines` returned 6 late or at-risk lines for the next 10 working days. `po-status` returned the hero PO with Tom's words.
- `log-supplier-update` recorded "Petra called: the 22 t leave on Monday 28 Dec and will be at your dock on Wednesday 30 Dec." as "at your dock Wed 30 Dec". Arrivals then read it back to the supplier, and JSM's own rule moved the request back to Waiting for support.
- The good news on the hero PO, "all 4000 tins and the lids ship tomorrow", put both lines back before the need date: "All 2 open lines expected before they're needed".
- `ask-supplier-now` sent a "still on track?" check, logged as "Checked now by Saurabh Gupta via an AI assistant".

From `forge logs -e production`, which logs who called, with the context keys but never their values:

```
INFO    2026-12-21T08:14:34.839Z da0a3fdf-9b62-46f5-b5e9-f1e99a7455cd called late-lines via MCP or another client (context keys: cloudId,moduleKey,userAccess)
INFO    2026-12-21T08:14:35.256Z da0a3fdf-9b62-46f5-b5e9-f1e99a7455cd action late-lines {"results":6,"within":10,"supplier":null}
INFO    2026-12-21T09:47:12.964Z d7b3c173-db64-40c9-937b-ddb008093650 read reply {"model":"claude-sonnet-5-5","ms":3740,"attempt":1,"usage":{"input_tokens":2303,"output_tokens":460},"statements":2,"needsHuman":false,"dropped":0}
INFO    2026-12-21T10:39:20.069Z e78ae0a6-922a-4938-bb03-b07b73328760 action ask-supplier-now {"action":"recheck","by":"buyer","via":"mcp"}
```

The full transcripts are in `proof/mcp.txt` and `proof/golden-journey.txt`.

**An open skill for third-party agents.** `skills/arrivals/SKILL.md` (MIT) teaches any MCP-capable agent:
- the buyer's vocabulary (Needed, Promised, Expected; a ship date is not a dock date);
- which tool answers which question;
- to quote the supplier and never compute a date itself;
- to use the two write tools only with the supplier's real words, or when the person asks.

**Judges:** the MCP tools are off by default on each site. A site admin enables them in admin.atlassian.com › Apps › Sites › your site › Connected apps › Arrivals - supplier deliveries › Details › Tools › "Expose tools to MCP-compatible apps". The endpoint is `https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`.

## Bonus: Best Agents

The **Arrivals** agent (`rovo:agent`) is the purchasing team's delivery tracker. It uses the same seven actions, so it works from the same records and rules as the panel, the list and the MCP tools. Two of the actions write: `log-supplier-update` (CREATE) and `ask-supplier-now` (TRIGGER).

The agent's prompt fixes the vocabulary (Needed, Promised, Expected, ship vs dock) and tells it to quote the supplier and never invent a date. Its four conversation starters work on the sample as installed. The planner gets status without interrupting the buyer ("I'm always chasing buyers for updates", an aerospace planner).

**Run for real.**
- **Production.** On 21 Dec 2026, a planner asked "Will the tins for filling run FR-2201 make it?" next to the Arrivals list. The agent called `late-lines` twice: the first filter matched nothing, so it widened it. It answered: "No, the tins for filling run FR-2201 are expected to be late by 4 working days", and listed each line with its dates and Tom's words.
- **Development build.** The write action ran behind Rovo's own **Please review** card. It exposed a real bug: on a Monday, "the rest ships Monday" was read as today, and the update replaced the whole line. We fixed it both in the reader and in code, then replayed the same words correctly.

- **Production, 22 December.** The same write ran behind the review card: Rovo showed the PO and the supplier's words, and nothing was recorded until **Confirm selected** ([transcript](proof/rovo-agent.md)). It also runs through MCP (above).

From `forge logs`:

```
INFO    2026-12-21T08:13:35.794Z b956c67f-165d-4273-b0ea-16701adcf1df called late-lines via Rovo agent (context keys: agentId,accountId,cloudId,moduleKey,userAccess)
INFO    2026-12-21T08:13:37.919Z 3a6bbb09-70e5-429d-a6c4-5e0b1ed3f29d called late-lines via Rovo agent (context keys: agentId,accountId,cloudId,moduleKey,userAccess)
INFO    2026-12-21T08:13:38.219Z 3a6bbb09-70e5-429d-a6c4-5e0b1ed3f29d action late-lines {"results":2,"within":null,"supplier":null}
INFO    2026-12-21T07:24:17.955Z  called log-supplier-update via Rovo agent (context keys: agentId,accountId,cloudId,moduleKey,userAccess)   [development build]
```

The transcript is in `proof/rovo-agent.txt`.

**Guard rails**
- The model only reads. Code decides and writes every supplier-facing word.
- Rovo asks the person to confirm before a write action runs (seen for `log-supplier-update`). Agents run by Automation rules can't call write actions at all.
- `ask-supplier-now` works only for the buyer or the project's service team. It writes as the person who asked, and logs who that was.
- Actions read Jira as the person asking, so they only see the POs that person can see.

## Challenges we ran into

- **A promise is slippery.** "Ships thu" is not "arrives thu". "The rest the week after" is a window. "Monday", said on a Monday, means next week. A reply can move half a line and leave the other half alone. Each of these broke something once; each is now a code check or a unit test.
- **Fitting JSM's own rules instead of fighting them.** Testing in production found two clashes:
  - JSM's "comment → status" rule moved requests back to Waiting for support 1.4 s after Arrivals asked, because the buyer wasn't on the project's service team. Setup now adds the buyer, and the admin page warns when they're missing.
  - Read-backs started the supplier-reply SLA although they need no answer. They now come from the app and leave the status alone.
- **Queue pages can't be limited to one project.** JSM lists an app's queue page in every service project. In other projects, the Arrivals page now says where Arrivals runs, with a link.
- **No real email on the shared demo site.** Outgoing mail was turned off site-wide by a provisioning bot. Arrivals' messages land on the requests as they should, and JSM would email them with mail on. We proved the reply path with phone updates through the panel, Rovo and MCP, which run the same pipeline as an emailed reply.
- **Measuring honestly.** It is easy to tune a prompt on the cases you test with. The held-out set was written afterwards by a different agent, from the label rules alone.

## Accomplishments that we're proud of

- A fresh install of the production build was set up from the admin page in about 50 seconds. The whole journey then ran on the hero PO: the reply read in 3.3 s, the split, the late line, the read-back, the hand-off, the expedite, the supplier's good news and the hand back. JSM's statuses and the SLA did the right thing at every step.
- 72 of 72 supplier replies read correctly, with no harmful errors. Every reading is still read back to the supplier and can be undone.
- Real order-to-receipt history from a real paint and coatings company behind every sample supplier.
- It adds no new portal for suppliers and no new screen habit for buyers. It uses JSM's own requests, customers, statuses, SLA and **Assigned to me**.
- The production build is eligible for **Runs on Atlassian** (`forge eligibility`). There is no remote backend and no egress, and replies are read by Forge LLM inside Atlassian.

## What we learned

Reading supplier email with AI is not new: SourceDay, Lio, Didero and Microsoft's Dynamics 365 procurement agent all do it, and some predict arrival from supplier history. The hard part is deciding who does the work, and when. In Arrivals, the agent works in the open, in the request thread the team can already see. It is only as confident as the supplier's own words allow, and it hands over exactly when a person has to decide. The buyer takes over by simply replying. Planners get their answer from Rovo or their own AI. Arrivals doesn't make the buyer faster at chasing. It takes most of the chasing off the buyer's desk and leaves them the decisions.

## What's next

- One buyer per supplier or per PO (today one buyer runs each installation), taken from the purchasing group in the open-PO report.
- Telling the people whose job slips when the buyer accepts a late date.
- Dates written straight into the ERP. Today **Copy dates** on the list gives a table to paste into Excel.
- Transit times learned from receipts instead of set per supplier.
- Templates in the supplier's language. The reader already handles replies in other languages.
- A Marketplace listing.

## Built with

Atlassian Forge, Jira Service Management, Jira, Rovo (agent and actions), Forge MCP (`rovo:mcp`), Forge LLM (Claude Sonnet 5.5), UI Kit, Forge KVS, Forge async events, scheduled triggers, Node.js 24, Mermaid. Data: BPI Challenge 2019 (4TU.ResearchData, CC BY 4.0).

## Try it

Install with the link above, then follow `submission/JUDGE-INSTALL.md` (about 15 minutes):
1. Jira settings › Apps › **Arrivals setup** › **Create example project** (about a minute).
2. Open PO 4500018342 · Hollis Can Co., then **Add supplier update** › **Phone call**, and paste Tom's reply.
3. Ask the **Arrivals** agent in Rovo, and connect an MCP client.

You need a site with Jira Service Management and Rovo. JSM emails suppliers only when the site's outgoing mail is on. The sample uses undeliverable `example.com` addresses unless you choose your own inbox. To use the MCP tools, an admin enables them first (see above).

The paint plant, its suppliers, people and POs are sample data. Each sample supplier's order-to-receipt history is real (BPI Challenge 2019, CC BY 4.0).

## AI assistance

*(human: review and adjust)* This entry was built with AI coding agents directed by the entrant: Claude Code for the research, code, tests, documents and diagrams, and Codex for parts of the research and the held-out evaluation set. Replies are read in the app by Forge LLM (Claude Sonnet 5.5). Libraries: the Forge SDKs, React and the MCP TypeScript SDK (for the test client). The diagrams are written in Mermaid and exported with mermaid-cli. No pre-existing project code was used.
