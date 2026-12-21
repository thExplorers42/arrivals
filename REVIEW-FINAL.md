# Arrivals (supplier-deliveries): final judge-style review (Codegeist 2026)

Reviewer: an independent pass, read cold, the way a Devpost judge would read it. Date: 21 Dec 2026, about 16:00 UTC.

I read `codegeist-context/JUDGING.md`, `hackathon/hackathon.md` and `sources/extra-codegeist-main.md`, plus `apps/SHARED-BRIEF.md` (all its UPDATEs) and `apps/FINISH-PLAN.md`. From the app I read README, DONE, STATUS, BLOCKERS, JUDGING-PLAN, USER, SPEC, DATA, DECISIONS, `submission/*` (DEVPOST, JUDGE-INSTALL, DEMO-SCRIPT, ARCHITECTURE, the skill), `proof/*`, `eval/RESULTS.md`, `app/manifest.yml` and `manifest.prod.yml`. I skimmed `app/src` (index, actions, agent, sample, setup, view, plan) and looked at the five screenshots in `submission/screens/`. I ran `npm test`: 28 of 28 pass, in 85 ms.

Note on paths: the proof is in `proof/`, not `submission/proof/`.

## Verdict in one paragraph

This is a mature, honest and well-engineered entry. It has a clear person (a buyer or buyer-planner at a mid-size manufacturer), backed by real job ads and about 60 sourced quotes, and a real-data anchor (the BPI 2019 purchasing log of a paint maker). The build is native and uses JSM the way it was meant to be used: one request per PO, the supplier as a JSM customer and organization, the email channel as the thread, assignment as the hand-off, **Assigned to me**, a JSM SLA, and indexed issue properties for JQL. The one smart layer is the model reading replies, and code throws out any quote that isn't word for word. The reading is measured (Sonnet 72/72 against Haiku 46/72, on a held-out set written by another agent).

The production build (2.11.0) is the one installed. The golden journey, the second half (expedite, the good news, hand back) and the MCP read and write tools are all proven on production with `forge logs`. The production manifest has no test web triggers. Panel scoping is correct, and the queue-page leak is handled gracefully.

What holds it back is not the code:
- **There is no film, no install link, and no public repo.** So none of the proof is visible to a judge yet.
- **The product's own promise, "Arrivals emails each supplier", has never been seen working end to end**, because outgoing mail is off on the shared site.
- **The Rovo write action was only ever run on the development build.**
- **Two small UI numbers contradict each other on the hero screen:**
  - "4 days late" is really 4 *working* days; on the Valmont row that is 7 calendar days.
  - The panel gives both "3 days late at the median" and "late ones by 4 days at the median".
- **Five of the team's seven entries sit in Specialized Industries.**

Fix the first two and Arrivals is a credible top-3 contender in its category, with a good shot at Best MCP.

## Scores (1–5, 20% each; ties are broken in the order Tech > Design > Impact > Innovation > Presentation)

| Criterion | Score now | Ceiling with the fixes |
|---|---|---|
| Technological Implementation | **4** | 5 |
| Design | **4** | 5 |
| Potential Impact | **4** | 4–5 |
| Innovation / Idea | **4** | 4 |
| Presentation | **3** (no film, link or public repo yet; the script on paper is a 4–5) | 5 |

### 1. Technological Implementation: 4

**What a judge sees.**
- **The manifest** (`app/manifest.yml`, about 275 lines):
  - `jira:issueContext` with an `entityPropertyExists` display condition (l.191–205), so it is scoped correctly;
  - a `jiraServiceManagement:queuePage`, a `jira:adminPage`, and a comment trigger with `ignoreSelf` and a property filter (l.134–142);
  - an hourly scheduled trigger feeding an async consumer;
  - Forge LLM;
  - an indexed entity property with 8 JQL aliases;
  - `rovo:agent`, 6 actions (2 of them writes) and `rovo:mcp`;
  - offline impersonation, so asks go out as the buyer.
- **One engine** (`app/src/core/`) behind the panel, the list, the hourly loop, Rovo and MCP.
- **A measured extraction eval** (`eval/RESULTS.md`), including a re-run after the "current plan" fix, which honestly says what that re-run does *not* test.
- **Real bugs found live and fixed, each with a written decision:**
  - "Monday" said on a Monday (DECISIONS 35);
  - a partial-line replace (DECISIONS 36);
  - JSM's comment-to-status rule (DECISIONS 41);
  - read-backs starting the SLA (DECISIONS 42).
- **Production proof:**
  - `proof/golden-journey.txt` §1–4;
  - `proof/mcp.txt` A, with tools/list and read and write calls from an OAuth 2.1 client, with log lines;
  - `proof/rovo-agent.txt`, the production read call at 08:13.

This is clearly not a wrapper, and it doesn't run one hard-coded path: 14 sample POs in different states, three languages in the sample replies, and splits, windows and questions.

**What holds it below 5.**
- **The email loop is unproven.** The core promise is "asks suppliers by email, reads their replies". On this site:
  - no email ever left it (outgoing mail is off, BLOCKERS 1);
  - in production, the supplier-side comment trigger (`index.js:42–49`, `supplierSide`) was only exercised by the buyer-takeover path (SDL-63);
  - the supplier-reply path was proven on the development build in SDL2 (DECISIONS 27);
  - every production reading went through "Add supplier update" or MCP.

  A judge who replies by email is the first to test that path on production.
- **The Rovo write action ran only on development** (`proof/rovo-agent.txt` l.18–48). Production has one read call, and its first attempt returned 0 results (l.13). Yet `README.md:175` says the Rovo proof includes "the write action behind Rovo's own confirmation card" and doesn't mention that this was on the development build.
- **"Fresh install" means the shared, heavily used demo site** (an SDL project already existed, and the coordinator switched MCP on). Nobody has installed it from the **distribution link** on a clean site as a judge would. DONE.md "Limits" also says the project-name-clash fix "has not run live".
- **The two MCP and Rovo write tools have no human gate:**
  - `ask-supplier-now` lets any user who can see a PO email the supplier **as the buyer** (impersonation; `actions.js:150–160`, `agent.js:181–186`). The PO log then records it as "Checked now by the buyer" (`agent.js:186`; `proof/mcp.txt` l.33), even when a planner's AI made the call.
  - Only SKILL.md rule 5 asks the client to confirm first. A judge who cares about agent safety will read this as "AI sends email as someone else and the log says it was them".
- **Minor:** if the key **ARR** already belongs to an existing service desk on the judge's site, `ensureProject` silently reuses it (`setup.js:30–31`) and puts 14 sample POs into it.

**Fixes to reach 5.**
1. Install from the **production distribution link** on a clean second site, walk `JUDGE-INSTALL.md` by hand, and switch MCP on there. On a site you own you can turn outgoing mail on: do one real email round-trip (Ask now, then reply from the plus-address, then the panel reads it), and save the log lines in `proof/`. This also proves the production supplier-side trigger.
2. Run the Rovo write once on production ("Hollis just called: …"), screenshot the "Please review" card, save the log line, and fix the README:175 wording.
3. Name the caller in `ask-supplier-now`: use the reason and log "Asked now by <name> via Rovo/an AI assistant", the way `log-supplier-update` already does (`actions.js:141`). Optionally let only the buyer, or a member of the service team, trigger it.
4. Have setup refuse an existing project key unless it is the one Arrivals set up: "ARR is already a project; choose another key".

### 2. Design: 4

**What a judge sees (screenshots).**
- `arrivals-list.png` answers the buyer's question at once: "4 POs need you. Arrivals is following up 9 POs with suppliers. 7 open lines are late or at risk". The **Needs you** rows each carry one sentence of why ("No reply from Pacific Pail in 5 working days (2 reminders sent)"), and a footer defines the three dates.
- `po-request.png`: the purple **Needs you** box with the quote "rest the week after" — Tom Reyes, and three choices, sits in the right column next to the native request.
- `panel-why.png`: each date explains itself, and the panel says "Promise record: sample data" (`delivery.jsx:159`).
- `setup-sample.png`: a calm, one-button setup.

All of it is UI Kit, in Jira's own words, with no AI theatre. It follows the SHARED-BRIEF rule "the tool stays standard and calm".

**What holds it below 5.**
- **"4 days late" means working days, unlabelled.** The lozenges use `${plural(daysLate,'day')} late` (`view.js:13`, `:142`, `:193`), but `daysLate` is `workdaysBetween` (`core/plan.js:170`). On `arrivals-list.png`, Valmont is needed Mon 28 Dec and expected Mon 4 Jan: that's 7 calendar days, shown as "4 days late". The text beside it says "4 working days late". A judge will think it's a bug.
- **Two medians on one panel.** The Expected sentence says "At the median their promises run 3 days late (6 of the last 9 were late)" (`core/plan.js`). The supplier record below says "Kept 3 of their last 9 promises; late ones by 4 days at the median" (`view.js:61`; the median of the late ones only is 3.5, rounded to 4). The film's twist line uses "three days late". Same panel, same screen, two numbers.
- **"22–49 days across the last 200"** (`core/plan.js:118`) reads as a min–max range. It is really the 20th to 80th percentile.
- **First-run friction.** The template SLAs ("Time to resolution 24h") stay on the judge's sample project unless they follow the optional SLA steps (JUDGE-INSTALL "Optional"). The next day, every PO shows a breached SLA. The queue page also shows in every service project (handled with an empty state, `payloads.js:29`; `queue.jsx:295`).
- **Small oddities:**
  - "Tom Reyes raised this request via API" on every PO (`po-request.png`);
  - a green **On track** lozenge on a **Needs you** row (Iris Colour). The status is about dates and the hand-off is about a question, but the two together read as a contradiction.

**Fixes to reach 5.**
1. Lozenge text: "4 working days late" (or "Late · 4 work days" if 320 px forces it), in all three places in `view.js`. Re-shoot `arrivals-list.png` and `po-request.png`.
2. Use one slip number. In `supplierRecordText`, say "Kept 3 of their last 9 promises; at the median their promises run 3 days late" (the same statistic the Expected sentence uses). The Rovo `supplier-record` action already returns the panel's sentences, so it follows.
3. "(22–49 days for most orders)" or "(usually 22–49 days)" instead of "across the last 200".
4. In the Needs you tab, show the status as the reason type (for example "Question") instead of a date lozenge, or drop the green lozenge on question hand-offs.
5. The setup success message should name the SLA step in one line ("JSM's template SLAs don't fit orders that are open for weeks: replace them with Supplier reply, 1 minute, see guide").

### 3. Potential Impact: 4

**What a judge sees.**
- A named role with real job-ad duties (`USER.md` §1: Nordstrong, Quantum Space, Enpro, Holland).
- Pains quoted with URLs ("100 emails a day"; "PO goes out, supplier confirms, then the ship date moves. Then moves again."; the Epicor "three dates" wish, which the product answers literally).
- A before/after table (`USER.md` §6).
- An honest "we claim no % faster" (`JUDGING-PLAN.md:77`).
- Real data: 24.1% of 120,128 goods lines had an order confirmation recorded.

**What holds it below 5.**
- **Does a buyer live in JSM?** `USER.md:15` admits that Jira appears in one buyer posting "as a plus". The pitch needs one sentence on who installs this (the IT or ops team that already runs JSM for the plant). Without it, a judge wonders whether the buyer would ever open Jira.
- **The 24.1% figure is stretched in the film.** DATA.md is careful: the log records *that* a confirmation arrived, not *what date*, and many large vendors show 0%, which may just be a recording practice. The film says "three in four order lines never got a confirmed date **at all**" (DEMO-SCRIPT beat 3), which overstates what the data shows. DEVPOST l.41 ("never got one in the system") is fine.
- **The eval replies are written, not real.** README:160 and DEVPOST:194 say "48 labelled supplier replies". `eval/RESULTS.md:3` says another agent wrote them. A reader will assume real supplier emails.
- **No measured "before" number.** That is acceptable (and honest), but it caps Impact.

**Fixes.**
1. Film beat 3: "…three in four order lines never had a supplier confirmation recorded."
2. README and DEVPOST: "48 supplier replies we wrote in 16 styles that buyers describe, then 24 held-out replies written by a different agent".
3. One sentence in DEVPOST Inspiration: "Plants that already run JSM for IT or maintenance can give purchasing a project in a minute; suppliers need nothing new."

### 4. Innovation / Idea: 4

**What a judge sees.** DEVPOST "What we learned" says up front that AI reading supplier email is not new (SourceDay, Lio, Didero, Dynamics 365). The novelty claimed is *who does the work, and when*:
- Expected vs Promised, from the supplier's own record, explained in one sentence;
- risk-based re-checks (reliable suppliers get fewer emails);
- take over by simply replying, and hand back;
- planners asking Rovo or their own AI instead of the buyer.

That is a coherent, non-obvious approach. Suppliers as JSM customers (no portal) is the clever native move.

**What holds it at 4.** The headline twist ("their 'the week after' means Friday the 8th") rests entirely on the **sample promise record** (`sample.js:12`, `slips: [3,0,4,2,5,3,0,6,0]`). It is disclosed everywhere, which is good, but a judge sees that the "learning" part has never learned from real promises. Only the order-to-receipt history is real. That is a limit of public data (DATA.md §2), not a flaw, but it keeps the "aha" from being fully earned.

**Fixes.** None worth the time before submission. Keep the disclosure. In the film, say "on its record" rather than presenting it as fact about a real company (the script already labels it sample data in the upload text).

### 5. Presentation: 3 now (4–5 on paper)

**What a judge sees today.**
- No video, no install link, and "Repository: (human: link, if published)" (DEVPOST l.20–22). Every "see `proof/…`" in DEVPOST (l.221, 238) points at a repo judges can't open.
- The README top passes the 10-second test: a one-line pitch, then the user-flow Mermaid. The gallery PNGs exist, and DEVPOST orders them with captions.
- The script (`submission/DEMO-SCRIPT.md`) is properly story-first: a moment, the failure, the twist at about 1:20, one PO end to end, the save, and Rovo. Sources and disclosures are tabled.

**Risks.**
- **The film has no MCP beat.** The rules say the video must "show … bonus prize specifics" (hackathon.md l.45). If MCP is the lead bonus, that is a gap.
- **Dates in DEVPOST will be wrong for January judges.** The "One PO, start to finish" list (DEVPOST l.76–82) hard-codes "needed Mon 4 Jan", "Fri 8 Jan" and "ship tomorrow" with no note that the dates come from the 21 Dec run. JUDGE-INSTALL:28 and DEMO-SCRIPT do say this; DEVPOST doesn't.
- **The demo site state.** SDL-74 was played through. "Start the sample again" before filming is noted (STATUS:20) and must not be forgotten.

**Fixes.**
1. Record from the runbook, using the phone path if mail stays off. Add a 10–12 s MCP beat after Rovo: Claude Code (a real client, not the test client) running `po-status 4500018342`, or "Tom just called…" through `log-supplier-update`, with the panel updating. Keep it under 3:00.
2. Put the key proof inline in DEVPOST (3–4 `forge logs` lines per bonus), or publish the repo.
3. DEVPOST l.75: "(dates from a run on 21 Dec 2026; the sample is built relative to the day you set it up)".

## Red-flag sweep (what a judge would catch)

| Check | Finding |
|---|---|
| **Made-up data or slop** | Honest overall. Sample names, POs and promise records are labelled in every request description, the panel ("Promise record: sample data") and the `supplier-record` `dataNote`. Two overreaches: film beat 3 ("never got a confirmed date at all") and "48 labelled supplier replies" with no mention that they are written (see Impact). No invented statistics found in the README or DEVPOST. |
| **Test plumbing in production** | Clean. `manifest.prod.yml` drops the 3 dev web triggers (diff checked). `probe.js` and `dev.js` are still bundled (`index.js:13–14`) but have no module, so they can't be reached. The **repo's** `manifest.yml` still lists `dev-probe/dev-eval/dev-run`, and `manifest.prod.yml` is git-ignored (`.gitignore`). If the repo is published, a judge reading the manifest sees test triggers. README:196 explains this; P2. |
| **UI leaking onto other projects** | Panel: scoped by `entityPropertyExists` (manifest l.202–205). Queue page: shows in every service project (a platform limit), with a polite pointer (`payloads.js:29`). Admin page: global, as expected. Acceptable. |
| **Proof on dev, not production** | Golden journey, SLA and status behaviour, and MCP read and write: **production**. Rovo write action: **dev only**. Supplier-side comment trigger (the email reply path): **dev only** (DECISIONS 27). README:175 overstates the Rovo proof. |
| **Dates wrong in January** | The engine is relative: sample dates use `wd(n)` from today (`sample.js:50–138`), and closed days are this year's and next year's 25 Dec and 1 Jan (`setup.js:180`). I checked by hand that the hero stays "late" when set up on a Mon, Thu, Fri or Sat in January (need = wd(8); "thu" plus "the week after" plus 2 transit days plus a 3-day slip always lands after it), and that "ship tomorrow" brings it back in time. The only stale dates are in DEVPOST l.76–82 and the screenshot captions (fine as captions). |
| **Pitch numbers vs UI** | "4 working days late" (DEVPOST, panel text) vs the "4 days late" lozenges; "3 days at the median" (film, DEVPOST l.78, Expected sentence) vs "late ones by 4 days" (supplier record, same panel). Everything else matches: 14 POs, 6 suppliers, 3 Needs you on a new sample (`sample.js`: 18402, 18345, 18388), 72/72, 28 tests (verified), 6 tools. |
| **Claims not backed by proof** | "Rovo asks the person to confirm before either runs" (JUDGING-PLAN:92, DEVPOST:225). This is proven for CREATE on dev only; `ask-supplier-now` (TRIGGER) has never been called from Rovo. "A real email lands in a real mailbox" (DEMO-SCRIPT §4) is not yet true. |
| **Secrets** | No site host or emails in tracked docs or proof (grep: only `you@company.com` and `orders@valmont.example`). The proof contains the account holder's display name. That is fine if intended, but note it before publishing the repo. |

## Award eligibility and strategy

**Category.** Arrivals is eligible for **Apps for Specialized Industries** (manufacturing), which is what every document states, and the evidence fits it: manufacturer job ads, a paint-plant log, filling runs.

**Portfolio collision.** 5 of the team's 7 entries are in Specialized Industries (cra-desk, machine-change-log, robotaxi-reports, supplier-quality, supplier-deliveries), and supplier-quality is also "manufacturing suppliers". Only three places exist per category, and judges see these side by side.

**Recommendation: move Arrivals to Apps for Business Teams.** The coordinator or the user should confirm this.
- Purchasing is a business team. The category text names "finance", and buyers sit in finance or operations.
- The mechanics have nothing specific to manufacturing: any company that buys physical goods chases suppliers.
- The JSM business-team use case (a service project whose customers are suppliers) is exactly the "move faster with the right information" brief.
- Arrivals would face only leaver-ghosts and records-requests from the team there.
- The paint plant stays as the worked example.
- The edits: DEVPOST l.18, README:34, JUDGING-PLAN:3.

If the user prefers to keep the industry framing, Specialized is still a valid choice. Arrivals is then the team's most generic entry in that category, and the likeliest to lose a head-to-head with supplier-quality.

**Bonus (only one can be won per submission).** Select both if the form allows. **Lead with Best app with Atlassian MCP**, and make that write-up and the film beat the strongest.

| Bonus | Eligible? | Proof in `proof/` today | Cheap, genuine additions |
|---|---|---|---|
| **Best app with Atlassian MCP** (lead) | Yes: `rovo:mcp` with 6 tools (4 read, 2 write) plus an MIT `SKILL.md` (`submission/skills/arrivals-delivery-status/`); the prize text names skill.md files explicitly. | **Strongest evidence in the entry**: production tools/list, `late-lines`, `po-status`, `ask-supplier-now`, `log-supplier-update`, with log lines (`proof/mcp.txt` A), and the save step of the golden journey done over MCP (`golden-journey.txt` §3b). | (1) Film beat with a real client (Claude Code) as well as the in-house test client. (2) Name the caller in `ask-supplier-now` (Tech fix 3), because MCP judges will probe write safety. (3) Paste 3 log lines into the write-up. |
| **Best Agents** (second) | Yes: `rovo:agent` with 4 conversation starters and 6 reusable actions, including CREATE and TRIGGER. | Weaker: production has one read call (`late-lines`, 08:13); the write action and the other reads ran on dev. The "agent that does the chasing" is a scheduled trigger and queue, not the Rovo agent, so a Best Agents judge sees a Q&A agent with two writes. | Run the write on production (Tech fix 2). Skip `rovo:agentConnector`: DECISIONS 11 rightly rejects it as bolted on. |
| **Best Teamwork Graph** | Not targeted. | – | **Skip.** There is no natural object; a connector for POs would be forced. |
| **Best Marketplace** | Not eligible without a listing or a review ticket. | – | **Skip for this deadline** (the user's call). The production build is "Runs on Atlassian"-eligible, which helps if it is listed later. |

## "Best imaginable" pass (for the buyer, without forcing features)

The 10× version for a buyer at a mid-size plant, all on standard Atlassian surfaces:

1. **Learn real promise records from day one.** On first import, read the ERP's own promise-date history (ME2N has the confirmation and delivery date per schedule line). Each supplier's slip record is then real on day one, and the "sample promise record" caveat disappears for real users. The importer (`core/report.js`) already parses ME2N, so this is the highest-value next step and it fits the existing engine.
2. **Read the acknowledgement PDF.** Most suppliers answer with a PDF order acknowledgement, not prose. Forge LLM is text-only, so this means extracting attachment text (where Forge allows), with the same rule: quote verbatim or hand off. This is the biggest coverage gain for real inboxes.
3. **One buyer per supplier, from the report's purchasing group.** That turns "one buyer per install" (DONE Limits) into a team product. It is already in "What's next".
4. **Push Expected back to the ERP as a file the buyer imports**, so MRP plans on Expected, not Promised. This closes the loop the Epicor user asked for. Already in "What's next".
5. **Planner-side gate.** A planner's MCP client or a Jira automation asks "can filling run FR-2201 start Monday?" and gets a yes or no with the blocking lines. It is the same `late-lines` call, just shaped as a gate. This deepens the MCP story without a new surface.

None of these belong in this submission. Items 1 and 2 are the honest answer to a judge's "what would make this real?" and fit in "What's next" in one line each.

## Ranked fixes

Context: hackathon.md still says the deadline is 22 Dec 2026, 20:00 UTC. SHARED-BRIEF says an extension is expected. Plan for the 22 Dec deadline unless the new date is announced.

### P0: must do before submitting
1. **Record and upload the film** from `submission/DEMO-SCRIPT.md`:
   - before filming, run "Start the sample again" and pick the reply weekday as runbook step 5 says;
   - use the phone path if mail stays off;
   - add a 10–12 s **MCP beat** with a real client after the Rovo beat;
   - change beat 3 to "never had a supplier confirmation recorded";
   - keep it under 3:00.

   Affects: Presentation, both bonuses.
2. **Share the production install link and install it from that link on a clean second site.** Walk JUDGE-INSTALL steps 2–6 by hand, including the admin MCP switch, and paste the link into DEVPOST and JUDGE-INSTALL. If that site allows outgoing mail, do one email round-trip there and save the log lines. That one run also covers Tech fixes 1 and 2. Affects: Tech (Stage 1, "when tested").
3. **Make the proof visible in the Devpost form.** Either publish the repo (the user's call), or paste 3–4 `forge logs` lines into each bonus write-up. Add the "dates are relative" note at DEVPOST l.75. Affects: Presentation, bonuses.

### P1: should do (each is small)
4. **Lozenges say "working days"** (`view.js:13`, `:142`, `:193`), and the supplier record uses the same median as the Expected sentence (`view.js:61`). Then re-shoot `arrivals-list.png`, `po-request.png` and `panel-why.png` on production. Affects: Design, pitch-vs-UI.
5. **Run the Rovo write action on production**, save the log line, and fix README:175 ("development build" or the new proof). Do not claim confirmation for `ask-supplier-now` until it has been seen. Affects: Best Agents, honesty.
6. **`ask-supplier-now` names who asked** (via Rovo or an AI assistant) in the reason, the log and the internal note. Optionally, only service-team members may trigger it. Affects: Best MCP, Tech.
7. **Decide the category** (recommended: Business Teams; see above) and make DEVPOST, README:34 and JUDGING-PLAN:3 agree. Affects: award luck surface.
8. **Say the eval replies are written** ("48 replies we wrote in 16 styles…") in README:160 and DEVPOST:194. Affects: Impact, honesty.

### P2: nice to have
9. Use "usually 22–49 days" instead of "22–49 days across the last 200" (`core/plan.js:118`).
10. Setup refuses an existing project key that Arrivals didn't create (`setup.js:30–31`). The setup success line mentions replacing the template SLAs.
11. Don't show a green "On track" lozenge on question hand-offs in the Needs you tab.
12. If the repo is published: commit `manifest.prod.yml`, or say at the top of `manifest.yml` that the `dev-*` web triggers are stripped for production.
13. One DEVPOST sentence on who installs it (a plant that already runs JSM).
