# Arrivals

**Supplier delivery follow-up for buyers at manufacturers, inside Jira Service Management.** Arrivals asks suppliers for delivery dates, reads their replies, and checks every promise against that supplier's record. The buyer only sees the purchase orders that will hurt a job.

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

*Blue: what Arrivals does. Yellow: what people do ("you" is the buyer).*

A buyer at a mid-size manufacturer owns a few hundred open order lines with dozens of suppliers. Every week they ask each supplier for a date, re-type the answers into a spreadsheet, check again before the date, and answer "where is my stuff?" from planners all day. The dates they keep are only as good as the supplier's word: "PO goes out, supplier confirms, then the ship date moves. Then moves again." ([buyer](https://www.reddit.com/comments/1re436e/)).

Arrivals does that follow-up in Jira Service Management. Each PO is one request, each supplier is a JSM organization with its contacts as customers, and the email thread is the record. It keeps three dates per line: **Needed** (at your dock), **Promised** (the supplier's own words) and **Expected** (the promise adjusted by how this supplier kept past promises). It hands a PO to the buyer only when a person has to decide.

Built for Atlassian Codegeist 2026 on Forge (category: Apps for Specialized Industries, manufacturing). The judge steps are in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md), the architecture in [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md) and the film script in [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md).

## What it does

| Step in the buyer's week | What Arrivals does | Who decides |
|---|---|---|
| Bring in the open POs | **Update from open-PO report**: paste from Excel or upload a CSV/TSV. It recognises SAP ME2N column names and generic ones, European or US dates and numbers. A preview lists new POs, new suppliers, changed need dates and quantities, receipts, and tracked POs that dropped off the report. | The buyer applies the preview. Nothing changes before that. |
| Ask each supplier | One plain email per PO through JSM, sent as the buyer with a line saying Arrivals sent it. Working days and hours only, at most one email per PO per day. A reminder after 2 working days without a reply. | – |
| Read the reply | Forge LLM (Claude Sonnet) reads the reply: dates, ship or dock date, quantities and splits. Every fact must quote the supplier word for word, or code drops it. Arrivals then emails back what it noted ("reply if that's not right"). | The supplier can correct the read-back. |
| Know what to believe | **Expected** = the promise converted to a dock date with the supplier's transit days, then moved by that supplier's record ("6 of their last 9 promises ran late, by 4 days at the median"). With no promise yet, it comes from the supplier's order-to-receipt history. | – |
| Check before the date | Re-checks before the promised date: 3 working days ahead for suppliers who keep promises, 7 for those who don't. | – |
| Hand-off | Only when a line will now miss the date it's needed, the reply asks a question or proposes a change, or there's no reply after 2 reminders: the PO is assigned to the buyer with an internal note and the supplier's quote. It shows in JSM's **Assigned to me** queue. | The buyer: **Ask to expedite** (a draft to edit), **Accept the new date**, or **I'll handle it**. |
| Take over at any time | When the buyer writes to the supplier in the thread, Arrivals steps back and only records what the supplier says. **Hand back to Arrivals** resumes. | The buyer. |
| Status without asking the buyer | The Rovo agent **Arrivals** answers "what's late for next week's filling?" with POs, dates and the supplier's words. The same six actions are MCP tools for other AI clients. | Only two actions change anything: log a supplier update, and ask the supplier now (only when someone asks for it). Agents run by Automation rules can't call them. |
| Learn from receipts | **Mark received** (in the panel, or through the open-PO report) adds the delivery to that supplier's record. Any change can be undone. | – |

## Screens

All three are UI Kit screens in Jira, with Atlassian Design System components.

**The Arrivals list** (a JSM queue page in the project sidebar). It opens on what needs you:

![The Arrivals list: three POs need the buyer, each with one sentence saying why](submission/screens/arrivals-list.png)

**The Arrivals panel** on each PO request. Collapsed, it shows the answer ("No date, at risk", "3 days late"). Open, it says who is handling the PO and what happens next:

![A PO request with the Arrivals panel: waiting for the supplier's reply, a reminder due Tue 22 Dec, and each line's needed, promised and expected dates](submission/screens/po-request.png)

**Arrivals setup** (Jira settings › Apps): a sample project in about a minute, or one of your own service projects. It also shows how Arrivals writes to suppliers and each supplier's record.

## How it works

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 210, "rankSpacing": 70, "nodeSpacing": 30}}}%%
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
        actions["Rovo agent and MCP server: the same 6 actions"]
    end
    erp -- "paste, preview, apply" --> screens
    buyer -- "decides" --> screens
    mine -- "her POs" --> buyer
    supplier <-- "email" --> req
    planner -- "asks" --> rovo
    screens --> resolvers --> engine
    req -- "new comment" --> triggers --> llm --> engine
    rovo --> actions --> engine
    engine <--> store
    engine -- "asks and read-backs, sent as the buyer" --> req
    engine -- "hand-off: assign and a note" --> mine

    classDef app fill:#E9F2FF,stroke:#0C66E4,color:#172B4D
    classDef person fill:#FFF7D6,stroke:#B38600,color:#172B4D
    classDef jira fill:#F3F0FF,stroke:#6E5DC6,color:#172B4D
    class resolvers,triggers,llm,engine,store,actions app
    class buyer,supplier,planner,erp person
    class screens,mine,req,rovo jira
    style outside fill:#FFFFFF,stroke:#B7B9BE,color:#44546F
    style jsm fill:#F7F8F9,stroke:#B7B9BE,color:#44546F
    style forge fill:#F7F8F9,stroke:#B7B9BE,color:#44546F
```

- **The language model only reads.** Code decides every action and writes every word a supplier receives, from fixed templates. A statement the model extracts is kept only if its quote appears word for word in the reply, its date matches its phrase (weekday names must agree), it maps to one PO line, and its quantity fits the open quantity. If a check fails, the PO goes to the buyer instead of guessing.
- **One engine for every surface.** The panel, the list, the hourly agent run, the Rovo agent and the MCP tools all call the same code (`app/src/core/`), and they re-assess each PO as of today when they read it.
- **Native pieces do the plumbing.** JSM's email channel threads supplier replies onto the request. The `avi:jira:commented:issue` trigger (filtered to POs, ignoring the app's own comments) starts the reading. An hourly scheduled trigger queues one agent step per open PO on an async queue. Follow-ups go out as the buyer through offline user impersonation, with a line saying Arrivals sent them. The PO record is an issue property indexed for JQL (`arrivalsRisk`, `arrivalsNeed`, `arrivalsSupplier`, `arrivalsNeedsYou` and more), and the hand-off is a plain assignment. A JSM SLA, **Supplier reply** (2 working days, a one-minute setting in the install guide), times every ask natively.
- **The supplier's record** lives in Forge storage: order-to-receipt pairs and promise-to-receipt pairs, capped at 200 per supplier, with cached statistics. Receipts add to it; undo removes what they added.

The reply path, step by step:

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
    E->>R: Read-back email as the buyer, saying what was noted
    alt A line now misses its need date, or the reply asks a question
        E->>R: Assigns the PO to the buyer with an internal note and the quote
        R->>B: The PO appears in Assigned to me
    else Everything still fits
        E->>E: Schedules the next check from the supplier's record
    end
```

More detail, including the rules table and where each piece lives in the code: [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md).

## Measured, not assumed

**Reading replies.** 48 labelled supplier replies in 16 styles (terse, ship vs dock, splits, vague, no date, slipped again, forwarded chains, questions, other languages), run through the deployed pipeline ([eval/RESULTS.md](eval/RESULTS.md)). The prompt was not tuned on these cases.

| Model | Correct | Harmful errors | Needless hand-offs | Median latency | Tokens per reply |
|---|---|---|---|---|---|
| Claude Sonnet 5.5 (chosen) | 48/48 | 0 | 0 | 1.6 s | 2,208 |
| Claude Haiku 5.5 | 30/48 | 2 | 14 | 1.3 s | 2,346 |

48/48 means the true error rate is probably below about 6% (rule of three, 95% confidence), not zero. That is why every reading is read back to the supplier and every change can be undone.

**The problem is real in the data.** In the BPI Challenge 2019 purchasing log of a multinational paint and coatings company (CC BY 4.0), only **24.1%** of 120,128 goods order lines from 2018 ever had an order confirmation recorded, and **67.8%** of POs have a single line ([DATA.md](DATA.md)). Arrivals tracks one request per PO with its lines inside.

**Tests.** `cd app && npm test` runs 22 unit tests: dates and plant closed days, the expected-date model, reply checks, rules, templates and the open-PO report parser.

## Data: what is real and what is sample

The sample project is a paint plant, the same industry as the BPI 2019 log. Each of its six suppliers is backed by one real BPI vendor in the matching material category, and Arrivals imports that vendor's **real order-to-receipt history** (shifted by whole weeks so weekdays stay true). Supplier names, contacts, PO lines and past promises are invented; every sample request says so in its description. Sources and licences are in [DATA.md](DATA.md).

## Try it

Judges: follow [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) (about 15 minutes, including the Rovo agent and the MCP tools).

To run it from source on your own site:

```bash
cd app
npm install
forge register            # gives the app your own id
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira -e development
```

Then open **Jira settings › Apps › Arrivals setup** and click **Set up sample project**. You need a site with Jira Service Management, and Rovo for the agent. Development builds include three web triggers used for testing (`dev-run`, `dev-probe`, `dev-eval`); `scripts/prod-manifest.sh` writes the production manifest without them and checks it.

Developer tools: `scripts/dev.sh` drives the `dev-run` trigger (setup, agent steps, simulated replies, screen payloads, actions), `scripts/site.sh` is a small REST helper, and `scripts/shoot-ui.sh` renders all screen states locally from real resolver output. Their state lives in the git-ignored `.dev/` folder.

## What Arrivals does not do

- It doesn't write to your ERP. The open-PO report comes in; dates go out through Rovo, MCP, JQL and the list.
- It doesn't let the language model write to suppliers or decide anything.
- It doesn't send email outside working hours, or more than one email per PO per day.
- It doesn't email suppliers more than needed: one ask per PO, a reminder only when there's no reply, and one re-check before the promised date (closer to the date for suppliers who keep their promises).

## Credits

- BPI Challenge 2019: van Dongen, B. (2019), 4TU.ResearchData, [doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), CC BY 4.0.
- Built with Forge, UI Kit, Forge LLM, Rovo and Jira Service Management.
