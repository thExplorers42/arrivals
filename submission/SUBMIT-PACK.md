# Arrivals: Devpost submission pack (Codegeist 2026)

**The final Devpost text and image order are in the coordinator's fill pack (22 Dec 2026).** This file is the longer version it was cut from. The thumbnails to use are `devpost/thumbnail.png` and, on YouTube, `devpost/thumbnail-youtube.png`.

Prepared on 21 Dec 2026 from the repo, the proof files and the production screenshots. Nothing here has been published. Each block below is ready to paste. **HUMAN** marks a step only a person can do.

Deadline as written: **22 Dec 2026, 20:00 UTC** (Devpost locks the form at that time). Have every field in by 19:30 UTC.

---

## 1. Name and elevator pitch

**Name:** Arrivals

**Elevator pitch (locked by the user, 22 Dec 2026):** Your supplier said Tuesday. Should you believe it?

**Earlier options, not used** (the bar: "Stop typing and your page burns."):

| # | Pitch | Words | Note |
|---|---|---|---|
| 1 | **Your supplier promised Tuesday. Their record says Friday.** | 8 | Contrast plus a concrete day. It says "promises slip, and this knows by how much" but doesn't say how. True to the hero PO: Tom's "the week after" lands at the dock Tue 5 Jan; Hollis's record moves it to Fri 8 Jan. |
| 2 | Every supplier says yes. Not every yes arrives. | 8 | Plays on the name. Good stakes, but no concrete detail. |
| 3 | "The week after" really means Friday the 8th. | 8 | The film's repeatable line. Too cryptic without the story around it. |
| 4 | Suppliers just reply. The late ones find you. | 8 | Action plus consequence (the hand-off). Hides the record, which is the real twist. |
| 5 | Which supplier promise will stop your line? | 7 | A question for the reader. Generic. |
| 6 | Stop chasing suppliers. Start doubting their dates. | 7 | Catchy, but "doubting" sounds negative for a supplier-facing tool. |
| 7 | Parcel tracking for orders with no tracking number. | 8 | The metaphor from JUDGING-PLAN. Clear, but explains rather than intrigues. |

---

## 2. Category and bonus prizes

**Category: Apps for Business Teams** (purchasing). This was the coordinator's decision of 21 Dec, made to spread the team's entries. Purchasing sits in finance or operations, and any company that buys physical goods chases suppliers. The paint plant stays as the worked example. Specialized Industries (manufacturing) would also be valid.

**Opt in to:** Best app with Atlassian MCP. The form takes one bonus choice; the Rovo agent stays as a working extra.
**Don't opt in to:** Teamwork Graph (Arrivals doesn't use it) or Marketplace (Arrivals isn't listed).

### Bonus write-up: Best app with Atlassian MCP

> **A buyer's own AI asks "can I believe Tuesday?", then asks the supplier.** On 22 Dec 2026 we asked Claude Code, against the production install, whether to believe a supplier's Tuesday. It called `check-promise` and answered: don't plan on Tuesday 29 December, plan for Monday 4 January, because Iris Colour kept 2 of their last 6 promises. It noticed by itself that another line on the PO had no date and offered to ask. Told to ask, it called `ask-supplier-now`: the question went out in the PO's Jira request, from the buyer, and the PO's log names who asked, "via an AI assistant". Told what the supplier said on the phone, it called `log-supplier-update`: Arrivals recorded the words, found the line still 2 working days late, and handed the PO to the buyer in Jira. The conversation, with every tool call, is in `submission/proof/mcp-agent-transcript.md`.
>
> Arrivals exposes seven actions as MCP tools through `rovo:mcp`, so a planner can ask their own AI (Claude, Cursor, VS Code) "what's late for next week's filling runs?" without opening Jira. Five tools read: `check-promise`, `late-lines`, `arriving`, `po-status` and `supplier-record`. Two write. `log-supplier-update` runs a phone call through the same reading as an emailed reply. `ask-supplier-now` writes to the supplier, but only for the buyer or the project's service team; it sends as the person who asked, and the PO's log names them. Tools run with the signed-in person's Jira permissions. An open `SKILL.md` (MIT) teaches third-party agents the buyer's vocabulary (Needed, Promised, Expected; ship vs dock) and when the write tools may be used.
>
> On 21 Dec 2026, an outside MCP client signed in with OAuth 2.1 against the production install. It listed the tools (six then) and called `late-lines`, `po-status`, `log-supplier-update` and `ask-supplier-now`. From `forge logs`:
> ```
> INFO 2026-12-21T08:14:34.839Z da0a3fdf-9b62-46f5-b5e9-f1e99a7455cd called late-lines via MCP or another client (context keys: cloudId,moduleKey,userAccess)
> INFO 2026-12-21T08:14:35.256Z da0a3fdf-9b62-46f5-b5e9-f1e99a7455cd action late-lines {"results":6,"within":10,"supplier":null}
> INFO 2026-12-21T10:39:20.069Z e78ae0a6-922a-4938-bb03-b07b73328760 action ask-supplier-now {"action":"recheck","by":"buyer","via":"mcp"}
> ```
> **Judges: switch on the app's MCP tools first.** They are off by default. In admin.atlassian.com go to Apps › Sites › your site › Connected apps › Arrivals - supplier deliveries › Details › Tools › "Expose tools to MCP-compatible apps" › Enable tools. Then connect a client to `https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`.

### Bonus write-up: Best Agents

> The **Arrivals** Rovo agent (`rovo:agent`) is the purchasing team's delivery tracker. It has four conversation starters and the same seven actions as the MCP tools (five read; `log-supplier-update` is CREATE, `ask-supplier-now` is TRIGGER). So it answers from the same records and rules as the panel and the list, not from a chat wrapper. On the production install, a planner asked "Will the tins for filling run FR-2201 make it?". The agent called `late-lines`, widened its filter when the first call matched nothing, and answered "No, the tins for filling run FR-2201 are expected to be late by 4 working days", quoting the supplier for each line. Write actions show Rovo's own **Please review** card first; and on 22 December on production we saw it for `log-supplier-update`: nothing was recorded until **Confirm selected** ([transcript](https://github.com/thexplorers42/arrivals/blob/main/submission/proof/rovo-agent.md)). Agents run by Automation rules can't call either write action.
> ```
> INFO 2026-12-21T08:13:35.794Z b956c67f-165d-4273-b0ea-16701adcf1df called late-lines via Rovo agent (context keys: agentId,accountId,cloudId,moduleKey,userAccess)
> INFO 2026-12-21T08:13:38.219Z 3a6bbb09-70e5-429d-a6c4-5e0b1ed3f29d action late-lines {"results":2,"within":null,"supplier":null}
> ```

---

## 3. Devpost story ("About the project")

Paste everything between the markers. The images are local files for now. Upload them in the gallery first, then replace each path with its Devpost CDN URL (hackathon-submit skill, section 4.3). Every image has full alt text.

<!-- STORY START -->

## Inspiration

A buyer chases dozens of suppliers by email, and every new "yes" overwrites the last date. In one real paint maker's purchasing log, three in four order lines never had a supplier confirmation recorded.

## What it does

Each purchase order becomes a Jira Service Management request, and each supplier is a customer who just replies to email. Arrivals asks for dates as the buyer and reads the reply with Forge LLM; every date must quote the supplier word for word. Then it weighs the promise against that supplier's record. Tom at Hollis writes "rest the week after". That lands Tue 5 Jan, but Hollis's promises run 3 days late at the median, so Arrivals expects Fri 8 Jan, after the filling run. It writes back what it noted and hands the PO to the buyer. Planners ask the Rovo agent, or their own AI over MCP.

![The Arrivals panel on PO 4500018342 from Hollis Can Co.: Needs you, Expected Fri 8 Jan, needed Mon 4 Jan, line 10 is 4 working days late, Tom Reyes's words "rest the week after", and three buttons: Ask to expedite, Accept the new date, I'll handle it](devpost/gallery-1-hand-off.png)

![Further down the panel, each expected date says why: Hollis said it ships in the week of Mon 28 Dec, at your dock Tue 5 Jan with 2 working days in transit; at the median their promises run 3 days late (6 of the last 9 were late), so expect Fri 8 Jan](devpost/gallery-2-why.png)

![The Arrivals list: counts, delivery timeline, and open lines by week](devpost/gallery-3-list.png)

![Rovo chat with the Arrivals agent answering "Will the tins for filling run FR-2201 make it?": No, expected to be late by 4 working days, with each line's Needed, Expected and Promised dates and Tom's words](devpost/gallery-4-rovo.png)

*The sample is built relative to the day you set it up, so your dates will differ. These are from a run on 21 Dec 2026. The paint plant, its suppliers and its POs are sample data; each supplier's order-to-receipt history is real (BPI Challenge 2019, CC BY 4.0).*

![Who does what. White is people: the buyer pastes the open-PO report, the supplier answers in their own words, planners ask Rovo or MCP. Purple is Needs you: the buyer decides. Green is On track. Blue is Arrivals: it emails each supplier as the buyer, reads and quotes the answer, weighs it against the supplier's record, keeps following up when on track, and puts the PO in the buyer's Assigned to me queue when it will miss its need date](devpost/diagram-user-flow.png)

## How we built it

One Forge app (UI Kit) on Jira Service Management. A comment trigger and an hourly scheduled trigger feed one engine. Forge LLM only reads; code writes every supplier email from fixed templates. Rovo and MCP share seven actions.

![Architecture: people and outside parties (supplier, ERP report, buyer, planner) connect to Jira Service Management and Rovo (one request per PO, the Arrivals list and panel, Assigned to me with a Supplier reply SLA, Rovo chat and the Atlassian MCP server), which connect to the Forge app (comment and scheduled triggers with an async queue, Forge LLM reading replies with quotes checked by code, UI Kit resolvers, the Rovo agent and MCP server with the same 7 actions, the engine, and storage in an indexed issue property and Forge storage)](devpost/diagram-architecture.png)

## How it meets the Forge requirement

- Arrivals is built only on Forge. Its manifest declares these modules:
  - `jira:issueContext`: the panel, shown only on PO requests;
  - `jiraServiceManagement:queuePage`: the list;
  - `jira:adminPage`: setup;
  - the `avi:jira:commented:issue` trigger, an hourly `scheduledTrigger` and an async `consumer`;
  - `rovo:agent` with seven `action` modules, and `rovo:mcp`.
- It integrates with:
  - Jira Service Management: requests, customers, organizations, the email channel, statuses, an SLA and Assigned to me;
  - Jira: an issue property indexed for JQL, assignment and comments;
  - Rovo.
- Forge LLM reads the replies, and Forge KVS keeps the supplier records. There is no remote backend and no egress. `forge eligibility` says production 2.14.0 is eligible for Runs on Atlassian.
- It was built during the submission period. The first commit is from 20 Dec 2026.

## Challenges we ran into

- A promise is slippery. "Ships thu" is not "arrives thu"; "Monday", said on a Monday, means next week; a reply can move half a line. Each of these broke something once, and each is now a code check or a unit test.
- JSM's own rules fought us at first. Its comment-to-status rule moved requests back 1.4 s after Arrivals asked, because the buyer wasn't on the service team; setup now adds them. Read-backs started the supplier-reply SLA, so they now come from the app itself.
- Outgoing mail is off on our shared demo site. So we proved the reply path with phone updates through the panel, Rovo and MCP, which run the same pipeline as an emailed reply.

## Accomplishments that we're proud of

- 72 of 72 test replies read correctly by Claude Sonnet 5.5, with 0 harmful errors; Haiku 5.5 got 46. AI agents wrote the replies in 16 styles that buyers describe, and 24 of them were held out. They are not real supplier emails.
- Setup on a fresh production install took about 50 s, and Tom's reply was read in 3.3 s.
- Behind every sample supplier is real order-to-receipt history from a real paint and coatings company.
- 50 unit tests pass and `forge lint` is clean.

## What's next

Learning each supplier's real promise record from the ERP's own confirmation history on first import, one buyer per supplier, and a Marketplace listing.

## Bonus prizes

**Best app with Atlassian MCP.** A buyer's own AI asks "can I believe Tuesday?", then asks the supplier. On 22 Dec, Claude Code did both on production, and the PO's log names who asked (`submission/proof/mcp-agent-transcript.md`). Seven actions are MCP tools through `rovo:mcp`: five read, and two write (log a supplier's phone call; ask the supplier now, which only the buyer or their service team can do, and which logs who asked). An open `SKILL.md` teaches third-party agents when to use them. On 21 Dec, an outside client signed in with OAuth 2.1 against production, listed the tools and called both kinds. **Judges: switch on the app's MCP tools first:** admin.atlassian.com › Apps › Sites › your site › Connected apps › Arrivals - supplier deliveries › Details › Tools › "Expose tools to MCP-compatible apps". Endpoint: `https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`.

**Best Agents.** The Arrivals Rovo agent uses the same seven actions as the panel and the MCP tools. Asked "Will the tins for filling run FR-2201 make it?", it answered "No … late by 4 working days" with Tom's words. Write actions show Rovo's own Please review card first.

## Try it

- **Install:** [Install Arrivals (production)](https://developer.atlassian.com/console/install/466b780c-f181-4d16-aac3-b908ce477dc6?signature=AYABeA7j%2BFFA%2FaI9BByI1DL5kKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMHn%2BfV%2BHZwpchyb6BK5G2r%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6ehSi5jA%2B4He0QfmIi3aacCKKOOxZ53rqUS67UbGhSEJot8BTzH9AsapmCmskTQY8FYY4K0WZwifVbRzPsH3VAuY%3D&product=jira)
- **Judge guide (about 15 minutes):** https://github.com/thexplorers42/arrivals/blob/main/submission/JUDGE-INSTALL.md
- **Testing note:** use a site with Jira Service Management **and Rovo**. A Forge demo site (`forge site provision`) has both; Cloud developer sites have no Rovo. Go to Jira settings › Apps › Arrivals setup › Create example project, open PO 4500018342 · Hollis Can Co., then use Add supplier update › Phone call and paste "we can ship 2000 tins thu, rest the week after – waiting on coil". Outgoing mail is optional. Forge LLM's hourly budget is shared by every installation (about 20 full judge runs fit in an hour), so if a reading is refused, add the update again after the hour.
- **Code:** https://github.com/thexplorers42/arrivals

## AI assistance

We built Arrivals with AI coding agents that the entrant directed: Claude Code for the research, code, tests, documents and diagrams, and Codex for parts of the research and the held-out evaluation set. Inside the app, Forge LLM (Claude Sonnet 5.5) reads supplier replies, and code checks every quote. No pre-existing project code was used. The libraries are the Forge SDKs and React.

<!-- STORY END -->

---

## 4. Built with (Devpost tags)

`atlassian-forge`, `forge`, `jira-service-management`, `jira`, `rovo`, `mcp`, `forge-llm`, `claude`, `ui-kit`, `react`, `javascript`, `node.js`, `python`, `mermaid`

These are all used in the repo. Python is the BPI 2019 analysis scripts in `data/scripts/`, and Mermaid is the diagrams.

---

## 5. Judge install link

**DONE:** the installation link is [Install Arrivals (production)](https://developer.atlassian.com/console/install/466b780c-f181-4d16-aac3-b908ce477dc6?signature=AYABeA7j%2BFFA%2FaI9BByI1DL5kKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMHn%2BfV%2BHZwpchyb6BK5G2r%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6ehSi5jA%2B4He0QfmIi3aacCKKOOxZ53rqUS67UbGhSEJot8BTzH9AsapmCmskTQY8FYY4K0WZwifVbRzPsH3VAuY%3D&product=jira), pasted into the story, JUDGE-INSTALL.md and DEVPOST.md. How it was made (the owner of the Forge developer account):
1. Production is already deployed (2.32.0). Don't reinstall: a reinstall turns the MCP switch off on the demo site.
2. Open developer.atlassian.com › Developer console (`/console/myapps/`) › **Arrivals - supplier deliveries**.
3. Left menu › **Distribution** › Distribution controls › **Edit**.
4. Choose **Sharing** (not "Sharing within organization", because judges are outside the org). Fill in the app details (BLOCKERS.md §3 lists what the app stores) and **Save changes**.
5. Under the products to install on, choose **Jira** (JSM runs inside Jira).
6. Copy the **installation link**. Paste it in Devpost's "Try it out", in the story's "Try it" (in place of INSTALL-LINK), and in `submission/JUDGE-INSTALL.md` step 1.

Note: an app that has a licence in its manifest, or that was submitted to the Marketplace, can't be shared by link. Arrivals has neither.

---

## 6. Video

**VIDEO: none yet.** The user records it from [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md) (about 2:51). The title and description there replace the ones below. Videos stay out of the public repo and off YouTube for now (coordinator, 21 Dec).

For when it exists (Public, as the rules require):
- **TITLE:** `Arrivals · Your supplier said Tuesday. Should you believe it?`
- **DESCRIPTION:**
  ```
  Arrivals follows up open purchase orders with suppliers inside Jira Service Management. It asks each supplier for dates by email, reads their replies with Forge LLM, and checks every promise against how that supplier keeps them. The buyer only gets the POs that will hurt a job. Built on Atlassian Forge for Codegeist 2026, with a Rovo agent and MCP tools.

  Code and install guide: https://github.com/thexplorers42/arrivals

  Sample data: the paint plant, its suppliers, people and POs are invented. Each supplier's order-to-receipt history is real (BPI Challenge 2019, 4TU.ResearchData, CC BY 4.0). Both supplier replies are scripted and typed live; the wait for the second reply is cut.
  ```
- **CREDITS** (fill in from the real edit):
  ```
  Music: <track> by <artist> (<source>), licensed under <licence>  |  or "Music generated with <tool>"
  Voice: <the narrator's name, or "text-to-speech generated with <tool>">
  Data: BPI Challenge 2019, van Dongen, B. (2019), 4TU.ResearchData, doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1, CC BY 4.0
  ```

---

## 7. Repo readiness: `github.com/thexplorers42/arrivals`

**Proposed name:** `arrivals`. It matches the product name and is free in the org (checked 21 Dec).

**What the scan covered:** every blob ever committed on `main` and on all local refs (183 commits including T3 checkpoints), plus commit messages and author/committer fields. It checked for the Forge API token, the Forge account email, the demo-site host, `.dev/` token values, API-key and JWT patterns, private keys, web-trigger URLs, real-looking emails, sensitive file names and files over 20 MB. Values were never printed.

| Check | Result |
|---|---|
| Forge API token, Forge account email, demo-site host | Not found anywhere in history |
| `.env`, `.dev/` (tokens, web-trigger URLs), `node_modules`, raw data | Never committed on `main`; ignored by `.gitignore` |
| Real-looking emails in files | Only public ones: Atlassian's OpenAPI examples in `research/docs/`, an npm author in `package-lock.json`, and the `you@company.com` placeholder in `admin.jsx`. None belongs to the team. |
| Commit metadata | **24 commits carried a personal Gmail address as author and committer.** Rewritten locally (below). |
| Files over 20 MB, videos | None. The biggest file is `research/docs/jira-openapi.json` (2.5 MB). |
| Display names | The proof logs show the demo account's display name (the entrant's own name) in "via an AI assistant" lines. Intended; it is the entrant. |
| Local paths and the processing log | `BRIEF.md` and `research/briefs/*.txt` (the original briefs) hold absolute local paths that show the Mac's user folder name. `data/bpi2019/burst.log`, the record of the 4-minute BPI 2019 processing run, also names the temporary cloud VM's public IP and resource group (both deleted when the run ended) and a local log path. None is a secret, so they were left as written. |
| `.gitignore` | Covers `.env`, `*.env`, `.dev/`, `node_modules/`, raw BPI files and `research/samples/`. |
| README from scratch | Yes: "Try it" has install, register, deploy and install commands, and now names the prerequisites (Node.js 24, Forge CLI, `forge login`). |
| LICENSE | Added: MIT, matching the sibling repos and the skill's licence. |

**Done locally on 21 Dec 2026, so the repo is push-ready:**
- `git branch backup/pre-public` keeps the old history, before the rewrite. Keep it local.
- `git filter-repo --mailmap … --refs main` changed only `main`. The personal address on those 24 commits became `noreply@example.invalid`, and the author names are unchanged. File contents are identical: `git diff backup/pre-public main` is empty.
- The repo-local `git config user.email` is now `noreply@example.invalid`, so new commits stay clean.
- A re-scan of `main` after the rewrite found no secret values and no real emails in commit metadata or messages. In files, only the public examples above remain.
- **PUSH-READY: yes.**

**Push instructions (coordinator):**
- Push only `main`: `git push -u origin main`. `gh repo create … --push` pushes the current branch, so check that `main` is checked out.
- Never use `--all` or `--mirror`. `backup/pre-public` (the history before the rewrite, with the personal email) and the local `refs/t3/*` checkpoint refs (T3 Code's own snapshots) must stay local.

---

## 8. Images (`submission/devpost/`)

All of these are built from real production screenshots taken on 21 Dec 2026 (`submission/screens/`). The gallery images are crops with a heading; no pixels of the UI were changed. The thumbnails are drawn, not screenshots. Colours and font: [THEME.md](THEME.md). I checked each one at full size and at 320 px wide.

| File | Size | Use | What it shows |
|---|---|---|---|
| `devpost-thumbnail.png` | 1500×1000 | Devpost thumbnail | "Your supplier said Tuesday. Should you believe it?" with the app's timeline: promised Tuesday, expected Friday |
| `youtube-thumbnail.jpg` | 1280×720 | YouTube, later | The same design |
| `gallery-1-hand-off.png` | 1400×757 | Gallery 1, story | The panel after Tom's reply: Expected Fri 8 Jan, needed Mon 4 Jan, his words, three choices |
| `gallery-2-why.png` | 1400×932 | Gallery 2, story | The "why" sentences: at your dock Tue 5 Jan, 3 days late at the median, expect Fri 8 Jan |
| `gallery-3-list.png` | 1400×926 | Gallery 3, story | The Arrivals list: counts, delivery timeline, and open lines by week |
| `gallery-4-rovo.png` | 1400×1217 | Gallery 4, story | Rovo's answer for FR-2201 |
| `gallery-6-mcp.png` | 1400×918 | Gallery, second: the bonus | A real Claude Code conversation: is the promise good, then ask the supplier |
| `gallery-5-setup.png` | 1400×962 | Gallery 5 | Setup: which suppliers keep their delivery promises |
| `diagram-user-flow.png` | 1568×1968 | Story (optional gallery 6) | User-flow Mermaid diagram, re-rendered with a larger font for Devpost's width |
| `diagram-architecture.png` | 1568×2477 | Story (optional gallery 7) | Architecture diagram, top to bottom so its text stays readable (the README's left-to-right version is 2400×557) |

The `.mmd` sources of both Devpost diagram variants are next to them. Their node text is the same as the README's.

**Re-shot 21 Dec 2026 on 2.17.0** after the UI upgrade: galleries 1, 2, 3 and 5. Gallery 4 (Rovo) was re-shot on 22 Dec on 2.31.0. All frames, thumbnails and diagrams were redrawn in the app's theme on 22 Dec.

---

## 9. Final checklist

Done (local, 21 Dec 2026):
- [x] Name, pitch options and the pick
- [x] Category (Business Teams) and bonus opt-ins (MCP lead, Agents), with both write-ups and the judge line for MCP tools
- [x] Story with the Forge requirement, the testing note (needs Rovo) and the AI disclosure; numbers cross-checked against `proof/`, `eval/RESULTS.md` and `DATA.md`, and the 37 tests re-run
- [x] Built-with tags
- [x] Thumbnails (1500×1000 and 1280×720) and 5 gallery images from real screens, plus 2 Devpost-sized diagrams
- [x] Repo scanned; personal email removed from commit metadata by a local rewrite (backup kept in `backup/pre-public`); LICENSE, README prerequisites and AI-assistance section added; committed locally

Needs a person:
- [x] **DONE:** create the installation link (section 5) and paste it in 3 places
- [ ] **Coordinator:** create `thexplorers42/arrivals` (public) and push `main` only
- [ ] **HUMAN:** Devpost form. Name, pitch, story (upload the images to the gallery first and swap in their URLs), built-with tags, try-it links (install link and repo), category and bonus opt-ins, any extra questions, then tick the rules boxes and **Submit**. Check My projects shows it Submitted exactly once.
- [ ] **HUMAN (with the user's OK):** invite teammate Shiwani Mishra on Devpost (email in the hackathon-submit skill)
- [ ] **HUMAN:** video (none yet). When it exists: Public on YouTube (the rules require it), the link in Devpost and the README, and re-shoot the 5 screens after Reset example data
- [ ] Before judging: the developer account's Forge LLM billing check (BLOCKERS §3). Don't reinstall on the demo site (it would turn the MCP switch off)

If the form asks:
- **Atlassian products used:** Jira Service Management, Jira, Rovo (agent, actions, MCP)
- **App name in admin:** Arrivals - supplier deliveries
- **Forge app id:** `466b780c-f181-4d16-aac3-b908ce477dc6`
