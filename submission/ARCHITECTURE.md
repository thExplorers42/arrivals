# Arrivals architecture

Arrivals is one Forge app (Node.js 24, UI Kit) on top of Jira Service Management. JSM already does most of the job: each PO is a request, each supplier is an organization with its contacts as customers, the email channel threads replies, queues and SLAs work. Arrivals adds four things: reading replies, an expected date per line, the rules for who writes next, and one engine shared by the screens, Rovo and MCP.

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

PNG and SVG exports: `submission/diagrams/architecture.*`, `user-flow.*` and `reply-sequence.*`.

## Forge modules

| Module | What it is in Arrivals |
|---|---|
| `jira:issueContext` "Arrivals" | The panel on each PO request. A display condition on the `arrivals` issue property keeps it off every other work item. |
| `jiraServiceManagement:queuePage` "Arrivals" | The list: Needs you, At risk, All open, All. JSM lists queue pages in every service project, so elsewhere it says where Arrivals runs (DECISIONS.md 44). |
| `jira:adminPage` "Arrivals setup" | Sample project or your own project, how Arrivals writes to suppliers, the supplier records, Reset example data. |
| `trigger` on `avi:jira:commented:issue` | Supplier replies and buyer replies. Filtered in the manifest to POs, and `ignoreSelf` drops the app's own comments. Nothing Arrivals does itself needs it: setup, Ask now, expedite and updates added in the panel, Rovo or MCP run their step directly (proof/golden-journey.txt §6). |
| `scheduledTrigger` (hourly) and a `consumer` on an async queue | The agent loop: the hourly run queues one step per open PO, on working days and hours only. |
| `llm` (Forge LLM) | Reads supplier replies with Claude Sonnet 5.5 through one forced tool call. |
| `rovo:agent` "Arrivals" plus 6 `action`s | Answers planners and records phone calls. |
| `rovo:mcp` | The same 7 actions as MCP tools for outside AI clients. |

Scopes: read and write Jira work and service requests, read users, manage service-desk customers and request types, manage Jira configuration (setup creates the project and its request type), app storage. "Allow impersonation" lets Arrivals write as the buyer (offline user impersonation, `asUser(accountId)`).

## One reply, end to end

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

A phone call takes the same path: **Add supplier update** in the panel, or `log-supplier-update` from Rovo or MCP, adds an internal note with the supplier's words and hands the text to step 3.

### The model only reads

`app/src/llm.js` sends the reply, the PO's lines with their current plan, and today's date. The model must answer through one tool, `record_reply`: statements of the form line, quantity, kind (ship, dock, ready, shipped), date or window, and the **exact words** they come from. `app/src/core/extract.js` then keeps a statement only if:
- its quote appears word for word in the reply;
- its date agrees with its phrase ("thu" must be a Thursday; a bare weekday that names today means next week's);
- it names open lines on this PO;
- its date is plausible, and its quantity fits what is still open on the line.

Anything dropped, any question in the reply, or a proposed change sends the PO to the buyer instead of a guess. The model never writes to suppliers: every message comes from fixed templates in `core/templates.js`.

### The expected date

`core/plan.js` turns each promise into a dock date (ship + the supplier's transit working days, skipping plant closed days), then moves it by the supplier's record. The record is the median slip over their recorded promises (received minus promised, in days), from `core/stats.js`. With no promise yet, the expected date comes from their order-to-receipt history (median, with the 20th and 80th percentiles as the range). Each date carries one sentence saying how it was reached, for example "at your dock Tue 5 Jan … At the median their promises run 3 days late (6 of the last 9 were late), so expect Fri 8 Jan."

## Who writes next: the rules

`core/rules.js` decides one step per PO, in this order (defaults in `DEFAULT_POLICY`; the admin page shows them):

| # | When | Step |
|---|---|---|
| 0 | All lines received | done (the request is resolved) |
| 0 | The buyer took the PO over, or is deciding | nothing; Arrivals only records replies |
| 1 | A line is expected after its need date, on the supplier's own date (or on order history alone when the need is within 3 working days) | hand to the buyer |
| 2 | A promised dock date passed without a receipt | ask whether it shipped; hand over if the need is within 3 working days |
| 3 | Waiting for an answer for 2 working days | a reminder, at most 2, then hand over |
| 4 | Lines with no date | ask; after a reply without dates, one follow-up, then hand over |
| 5 | A promised date is near | a "still on track?" check, 3 working days ahead (7 for suppliers who are often late) |

Limits apply to every step:
- working days and hours only (8:00–17:00 in the buyer's time zone);
- at most one email per PO per day;
- nothing while the buyer handles the PO.

After a reply, `afterReply` picks one of four outcomes: read back what was noted, follow up on lines still without a date, hand over, or nothing.

## Messages, JSM statuses and the SLA

Arrivals fits JSM's own "When a comment is added → update the status" rule instead of changing it (DECISIONS.md 41–42):

| Message | Sent as | Request status | "Supplier reply" SLA |
|---|---|---|---|
| Ask, reminder, follow-up, expedite | the buyer (impersonation), with "Sent by Arrivals for <buyer>" | moves to **Waiting for customer** | starts |
| **Ask now** from the panel, Rovo or MCP | the person who asked (the buyer, or someone with JSM's agent permission in the project; anyone else is refused), and the PO's log names them and the channel | as above | as above |
| Read-back ("reply if that's not right"), "still on track?" check | the app | unchanged, or back to **Waiting for support** after a phone answer | paused (pause on Waiting for support) |
| Supplier's emailed reply | the supplier (customer) | **Waiting for support**, by JSM's rule | stops |
| Hand-off note | the app, internal | unchanged; the PO is assigned to the buyer | – |

Setup puts the buyer on the project's **Service Desk Team** role. Without that, JSM treats the buyer's comments as a customer's. The admin page warns when the buyer is missing from the role.

## Data

- **The PO** lives in one issue property, `arrivals`, on its request: lines, each line's plan (parts with quantity, kind, date or window and the quote), the agent's state and the activity log with undo data. Eight indexed JQL aliases (`arrivalsPO`, `arrivalsRisk`, `arrivalsNeed`, `arrivalsExpected`, `arrivalsLineNeed`, `arrivalsSupplier`, `arrivalsMode`, `arrivalsNeedsYou`) drive the list, the hourly run and the Rovo/MCP actions with plain JQL.
- **The supplier record** lives in Forge storage: order-to-receipt pairs and promise-to-receipt pairs, the latest 200 of each per supplier, each tagged with where it came from. In the sample, order history is real BPI Challenge 2019 data and promises are sample data. Receipts recorded through Arrivals add to them.
- **Settings** (project, buyer, working hours, plant closed days, sending choices) and a daily usage log are in Forge storage too.

Every screen, the hourly run and every action re-assess a PO as of today when they read it, so nothing shows a stale "late".

## Failure handling

- **One PO at a time.** A per-PO lock in Forge storage (`FAIL_IF_EXISTS`, 90 s expiry) keeps the hourly run, a reply and a buyer's click from writing over each other.
- **The model.** Two attempts per reply. If both fail, or the daily cap of 400 readings per site is reached, the reply goes to the buyer with the reason. Forge LLM's hourly quota (about $1 an hour for the app, shared by every installation) is not retried: the buyer is told the reply wasn't read and can add it again after the hour. Reading a reply is the only Forge LLM call. One reading takes about 2,300 tokens in and 200–500 out, about $0.006–0.010 on Sonnet 5.5. The sample is seeded from stored readings, so a full judge run makes 3 to 5 readings.
- **Transitions.** Moving a request tries the buyer, then the app. A transition that needs a resolution gets one. Failures are logged and don't stop the reply from being recorded.
- **Setup** can be run again and continues where it stopped. A project name already in use gets the key appended. Errors are shown as sentences.

## Where things are

| Path | What |
|---|---|
| `app/manifest.yml` | Modules, scopes, JQL aliases, display condition |
| `app/src/index.js` | Resolvers, triggers, queue consumer, the Rovo/MCP action entry points (each logs its caller) |
| `app/src/agent.js` | The agent: reply handling, steps, hand-offs, buyer decisions, sending as the buyer |
| `app/src/actions.js` | The seven Rovo/MCP actions |
| `app/src/llm.js`, `app/src/core/extract.js` | Forge LLM call and the checks on what it returns |
| `app/src/core/plan.js`, `stats.js`, `dates.js` | Expected dates, supplier statistics, working days |
| `app/src/core/rules.js`, `apply.js`, `templates.js` | Rules, applying statements with undo, the fixed email templates |
| `app/src/core/report.js`, `app/src/importer.js` | Open-PO report parsing and import |
| `app/src/setup.js`, `app/src/sample.js` | Project setup and the sample plant |
| `app/src/view.js`, `app/src/payloads.js`, `app/src/frontend/` | What each screen shows, and the UI Kit screens |
| `app/src/rovo/prompt.md` | The Rovo agent's instructions |
| `app/src/dev.js`, `app/src/probe.js` | Development-only web triggers, left out of the production manifest |

## How it was verified

- **28 unit tests** (`cd app && npm test`): dates and closed days, the expected-date model and its sentences, reply checks, rules, templates, panel wording, the report parser.
- **Reply reading:** 48 replies written by an AI agent from the label rules, plus 24 held-out replies written afterwards by a different agent (written test replies, not real supplier emails). Sonnet 5.5 got 72/72 with no harmful errors, Haiku 5.5 46/72 (`eval/RESULTS.md`).
- **On the demo site, production build:** a fresh install and setup, the whole journey through the real panel, the statuses and SLA for each kind of message, Rovo chat and an outside MCP client (`proof/`).
