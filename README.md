# Arrivals

*Your supplier said Tuesday. Should you believe it?*

**Supplier delivery follow-up for buyers at manufacturers, inside Jira Service Management.** Arrivals asks suppliers for delivery dates, reads their replies, and checks every promise against that supplier's record. The buyer only sees the purchase orders that will hurt a job.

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

*The colours are the app's: blue is Arrivals at work, green is On track, purple is Needs you ("you" is the buyer).*

A buyer at a mid-size manufacturer owns a few hundred open order lines with dozens of suppliers. Every week they ask each supplier for a date, re-type the answers into a spreadsheet, check again before the date, and answer "where is my stuff?" from planners all day. The dates they keep are only as good as the supplier's word: "PO goes out, supplier confirms, then the ship date moves. Then moves again." ([buyer](https://www.reddit.com/comments/1re436e/)).

Arrivals does that follow-up in Jira Service Management. Each PO is one request, each supplier is a JSM organization with its contacts as customers, and the email thread is the record. It keeps three dates per line: **Needed** (at your dock), **Promised** (the supplier's own words) and **Expected** (the promise adjusted by how this supplier kept past promises). It hands a PO to the buyer only when a person has to decide.

Built for Atlassian Codegeist 2026 on Forge (category: Apps for Business Teams, for purchasing; the worked example is a paint plant). The judge steps are in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md), every screen and action end to end (checked on the production install) in [USAGE-E2E.md](USAGE-E2E.md), the architecture in [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md), the film script in [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md) and proof from the demo site in [proof/](proof/).

## What it does

| Step in the buyer's week | What Arrivals does | Who decides |
|---|---|---|
| Bring in the open POs | **Import orders**: paste from Excel or upload a CSV/TSV. It recognises SAP ME2N column names and generic ones, European or US dates and numbers. A preview lists new POs, new suppliers, changed need dates and quantities, receipts, and tracked POs that dropped off the report. | The buyer applies the preview. Nothing changes before that. |
| Ask each supplier | One plain email per PO through JSM, sent as the buyer with a line saying Arrivals sent it, and the request moves to Waiting for customer. Working days and hours only, at most one email per PO per day. A reminder after 2 working days without a reply. | – |
| Read the reply | Forge LLM (Claude Sonnet) reads the reply: dates, ship or dock date, quantities and splits. Every fact must quote the supplier word for word, or code drops it. Arrivals then writes back what it noted ("reply if that's not right"). That needs no answer, so it comes from Arrivals itself and doesn't start the supplier's clock. | The supplier can correct the read-back. |
| Know what to believe | **Expected** = the promise converted to a dock date with the supplier's transit days, then moved by that supplier's record ("at the median their promises run 3 days late (6 of the last 9 were late), so expect Fri 8 Jan"). With no promise yet, it comes from the supplier's order-to-receipt history. | – |
| Check before the date | A "still on track?" check before the promised date: 3 working days ahead for suppliers who keep promises, 7 for those who don't. It asks for an answer only if something changed. | – |
| Hand-off | Only when a line will now miss the date it's needed, the reply asks a question or proposes a change, or there's no reply after 2 reminders: the PO is assigned to the buyer with an internal note and the supplier's quote. It shows in JSM's **Assigned to me** queue. | The buyer: **Ask to expedite** (a draft to edit), **Accept the new date**, or **I'll handle it**. |
| Take over at any time | When the buyer writes to the supplier in the thread, Arrivals steps back and only records what the supplier says. **Hand back to Arrivals** resumes. | The buyer. |
| Status without asking the buyer | The Rovo agent **Arrivals** answers "what's late for next week's filling?" with POs, dates and the supplier's words. The same seven actions are MCP tools for other AI clients. | Only two actions change anything: log a supplier update, and ask the supplier now. Ask now works only for the buyer or the project's service team, goes out from the person who asked, and logs who that was. Agents run by Automation rules can't call either. |
| Learn from receipts | **Mark received** (in the panel, or through the open-PO report) adds the delivery to that supplier's record. Any change can be undone. | – |

## Bonus: Best app with Atlassian MCP

**"They promised Tuesday. Should I believe it?"** Any AI assistant that speaks MCP can ask Arrivals, and act on the answer. This is Claude Code on the production install, on 22 December ([full transcript](submission/proof/mcp-agent-transcript.md)):

| The buyer types | The tool it calls | What comes back |
|---|---|---|
| *Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?* | `check-promise` | "Plan for Mon 4 Jan, not Tue 29 Dec." Iris kept 2 of 6 promises, and it's needed Wed 30 Dec. Claude also notices that the red paste has no date. |
| *Ask them for a date on the red paste now.* | `ask-supplier-now` | The supplier gets the question in the PO's Jira request, from the buyer. Claude shows the exact message, and the PO's log names who asked, "via an AI assistant". |
| *Pilar just called me back: the red ships Monday the 28th. Put it on record.* | `log-supplier-update` | Recorded with the supplier's words. Still 2 working days late, so the PO lands with the buyer in Jira. |

Seven tools through `rovo:mcp`: five read (`check-promise`, `late-lines`, `po-status`, `supplier-record`, `arriving`) and two write. Each runs with the signed-in person's Jira permissions, and only the buyer or their service team can write to a supplier. [skills/arrivals/SKILL.md](skills/arrivals/SKILL.md) (MIT) teaches Claude Code and other agents the workflow. To connect, a site admin switches the tools on, then:

```bash
claude mcp add --transport http arrivals https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6
```

[Setup steps for judges](submission/JUDGE-INSTALL.md#6-the-mcp-tools-3-minutes)

## Screens

The screens are UI Kit in Jira, with its charts and progress tracker, plus one component of our own: the delivery timeline, drawn in a UI Kit `Frame`. The shots are from the production install on the demo site, with the example orders. [UI-UPGRADE.md](UI-UPGRADE.md) has the design.

**The Arrivals list** (a JSM queue page in the project sidebar). Counts, a timeline of the most urgent deliveries, open lines by week, and the POs that need you:

![The Arrivals list: counts for Needs you, Late, At risk and On track; a timeline of the most urgent deliveries; open lines by week needed; and the POs that need the buyer](submission/screens/arrivals-list.png)

**The Arrivals panel** on each PO request. Collapsed, it shows the answer ("No date, at risk", "4 working days late"). Open, a timeline compares the date needed with the date to expect, a tracker shows the follow-up stage, and a box says who is handling the PO and what happens next. Here Tom at Hollis has just replied "we can ship 2000 tins thu, rest the week after – waiting on coil":

![PO 4500018342 after Tom's reply: Needs you, expected Fri 8 Jan against a need date of Mon 4 Jan, Tom's own words, and three choices: Ask to expedite, Accept the new date, I'll handle it](submission/screens/po-request.png)

Under **Details**, each date says why:

<img src="submission/screens/panel-why.png" width="404" alt="The panel further down: needed, promised and expected dates for line 10, the supplier's words, and why each half is expected when it is">

**Rovo**: a planner asks the Arrivals agent "Will the tins for filling run FR-2201 make it?" next to the list:

![Rovo chat with the Arrivals agent: No, the tins for filling run FR-2201 are expected to be late by 4 working days, with each line's dates and Tom's words](submission/devpost/gallery-4-rovo.png)

**Arrivals setup** (Jira settings › Apps): connect a service project or explore with example orders. Once it runs, it shows which suppliers keep their promises, how messages go out, and the schedule. Each screen opens with a short tour the first time a person sees it.

![Arrivals setup: a chart of promises kept and late for each supplier, above the supplier table](submission/screens/setup-suppliers.png)

## How it works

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

- **The language model only reads.** Code decides every action and writes every word a supplier receives, from fixed templates. A statement the model extracts is kept only if its quote appears word for word in the reply, its date matches its phrase (weekday names must agree), it names open lines on the PO, and its quantity fits what is still open. If a check fails, the PO goes to the buyer instead of guessing.
- **One engine for every surface.** The panel, the list, the hourly agent run, the Rovo agent and the MCP tools all call the same code (`app/src/core/`), and they re-assess each PO as of today when they read it.
- **Native pieces do the plumbing.** JSM's email channel threads supplier replies onto the request. The `avi:jira:commented:issue` trigger (filtered to POs, ignoring the app's own comments) starts the reading. Nothing Arrivals does itself needs that trigger: setup, Ask now, expedite and updates added in the panel, Rovo or MCP run their step directly (checked by hand on production, proof/golden-journey.txt §6). An hourly scheduled trigger queues one agent step per open PO on an async queue. Asks go out as the buyer through offline user impersonation, with a line saying Arrivals sent them, and move the request to Waiting for customer as JSM's own reply does. Read-backs and "still on track?" checks need no answer, so they come from the app and leave the status alone. Setup puts the buyer on the project's service team, so JSM's own status rule treats their messages as an agent's. The PO record is an issue property indexed for JQL (`arrivalsRisk`, `arrivalsNeed`, `arrivalsSupplier`, `arrivalsNeedsYou` and more), and the hand-off is a plain assignment. A JSM SLA, **Supplier reply** (2 working days, paused while the request waits for support; a one-minute setting in the install guide), times every ask natively.
- **The supplier's record** lives in Forge storage: order-to-receipt pairs and promise-to-receipt pairs, the latest 200 of each per supplier, each tagged with where it came from. Receipts add to it; undo removes what they added.

The reply path, step by step:

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Arial","background":"#FFFFFF","primaryColor":"#FFFFFF","primaryTextColor":"#292A2E","primaryBorderColor":"#7D818A","secondaryColor":"#E9F2FE","secondaryTextColor":"#292A2E","secondaryBorderColor":"#357DE8","tertiaryColor":"#F8F8F8","tertiaryTextColor":"#292A2E","tertiaryBorderColor":"#DDDEDD","lineColor":"#7D818A","textColor":"#292A2E","edgeLabelBackground":"#FFFFFF","titleColor":"#505258","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEDD","actorBkg":"#E9F2FE","actorBorder":"#357DE8","actorTextColor":"#292A2E","actorLineColor":"#7D818A","signalColor":"#7D818A","signalTextColor":"#6B6E76","sequenceNumberColor":"#FFFFFF","useGradient":false,"dropShadow":"none","labelBoxBkgColor":"#FFFFFF","labelBoxBorderColor":"#7D818A","labelTextColor":"#292A2E","loopTextColor":"#6B6E76","fontSize":"16px"}}}%%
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

More detail, including the rules table and where each piece lives in the code: [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md).

## Measured, not assumed

**Reading replies.** The test replies are written, not real supplier emails. An AI agent wrote 48 supplier replies from our label rules, in 16 styles that buyers describe (terse, ship vs dock, splits, vague, no date, slipped again, forwarded chains, questions, other languages). They ran through the deployed pipeline. Then a different agent, which never saw the prompt or the first set, wrote 24 held-out replies ([eval/RESULTS.md](eval/RESULTS.md)). The prompt was not tuned on either set.

| Model | First set | Held-out set | Harmful errors | Needless hand-offs | Median latency | Tokens per reply |
|---|---|---|---|---|---|---|
| Claude Sonnet 5.5 (chosen) | 48/48 | 24/24 | 0 | 0 | 1.6 s / 1.9 s | 2,208 / 2,358 |
| Claude Haiku 5.5 | 30/48 | 16/24 | 3 | 21 | 1.3 s / 1.2 s | 2,346 / 2,415 |

72 of 72 means the true error rate is probably below about 4% (rule of three, 95% confidence), not zero. That is why every reading is read back to the supplier and every change can be undone.

**The problem is real in the data.** In the BPI Challenge 2019 purchasing log of a multinational paint and coatings company (CC BY 4.0), only **24.1%** of 120,128 goods order lines from 2018 ever had an order confirmation recorded, and **67.8%** of POs have a single line ([DATA.md](DATA.md)). Arrivals tracks one request per PO with its lines inside.

**Tests.** `cd app && npm test` runs 50 unit tests: dates and plant closed days, the expected-date model, reply checks, rules, templates, the panel's wording, the open-PO report parser, the promise check, and the guards on Ask now and on AI reading (the real action code, with Jira and Forge LLM stubbed).

**Proof on the demo site** (production install, the build judges get; `forge logs` lines included):
- [proof/golden-journey.txt](proof/golden-journey.txt): a fresh install set up from the admin page, then the full journey on the hero PO (reply read in 3.3 s, line 10 split and 4 working days late, read-back and question to the supplier, hand-off, JSM status and SLA), and how each kind of message moves JSM's status and SLA.
- [proof/rovo-agent.txt](proof/rovo-agent.txt): the Arrivals agent answering in real Rovo chat on the production build. The write action behind Rovo's own review card was confirmed on production on 22 December ([transcript](submission/proof/rovo-agent.md)).
- [submission/proof/mcp-agent-transcript.md](submission/proof/mcp-agent-transcript.md): Claude Code using the MCP tools in one real conversation.
- [proof/mcp.txt](proof/mcp.txt): an outside MCP client signing in over OAuth, listing the tools and calling read and write tools.

## Data: what is real and what is sample

The sample project is a paint plant, the same industry as the BPI 2019 log. Each of its six suppliers is backed by one real BPI vendor in the matching material category, and Arrivals imports that vendor's **real order-to-receipt history** (shifted by whole weeks so weekdays stay true). Supplier names, contacts, PO lines and past promises are invented; every sample request says so in its description. Sources and licences are in [DATA.md](DATA.md).

## Try it

Judges: follow [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) (about 15 minutes, including the Rovo agent and the MCP tools).

To run it from source on your own site, you need Node.js 24 and the Forge CLI (`npm install -g @forge/cli`), signed in with `forge login`:

```bash
cd app
npm install
forge register            # gives the app your own id
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira -e development
```

Then open **Jira settings › Apps › Arrivals setup** and click **Create example project**. You need a site with Jira Service Management, and Rovo for the agent. JSM emails suppliers only when the site's outgoing mail is on (Jira settings › System › Outgoing mail); some new developer sites start with it off. Development builds include three web triggers used for testing (`dev-run`, `dev-probe`, `dev-eval`); `scripts/prod-manifest.sh` writes the production manifest without them and checks it.

Developer tools: `scripts/dev.sh` drives the `dev-run` trigger (setup, agent steps, simulated replies, screen payloads, actions), `scripts/site.sh` is a small REST helper, and `scripts/shoot-ui.sh` renders all screen states locally from real resolver output. Their state lives in the git-ignored `.dev/` folder.

## What Arrivals does not do

- It doesn't write to your ERP. The open-PO report comes in; dates go out through **Copy dates** (a table to paste into Excel), Rovo, MCP, JQL and the list.
- It doesn't let the language model write to suppliers or decide anything.
- On its own, it doesn't send email outside working hours, or more than one email per PO per day. **Ask now** (in the panel, or `ask-supplier-now`) sends when the buyer or someone on the service team asks.
- It doesn't email suppliers more than needed: one ask per PO, a reminder only when there's no reply, and one re-check before the promised date (closer to the date for suppliers who keep their promises).

## AI assistance

Arrivals was built with AI coding agents directed by the entrant: Claude Code for the research, code, tests, documents and diagrams, and Codex for parts of the research and the held-out evaluation set. Inside the app, Forge LLM (Claude Sonnet 5.5) reads supplier replies, and code checks every quote it returns. No pre-existing project code was used.

## Credits

- BPI Challenge 2019: van Dongen, B. (2019), 4TU.ResearchData, [doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), CC BY 4.0.
- Built with Forge, UI Kit, Forge LLM, Rovo and Jira Service Management.
- Licence: MIT ([LICENSE](LICENSE)).
