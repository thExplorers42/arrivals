# JUDGING-PLAN.md

**Category:** Apps for Business Teams (purchasing). Changed from Specialized Industries by the coordinator on 21 Dec 2026, to spread the team's entries: purchasing is a business team (finance or operations), the mechanics fit any company that buys physical goods, and the paint plant stays as the worked example.

**Bonus targets** (only one can be won):
- **Best app with Atlassian MCP (lead):** `rovo:mcp` exposing six actions, plus an open skill for third-party agents (`submission/skills/arrivals-delivery-status/SKILL.md`).
- **Best Agents (second):** a `rovo:agent` with the same six `action` modules.

Not targeted:
- **Teamwork Graph**, because it isn't natural here.
- **Marketplace**, because publishing is a human step. The Devpost text can serve as the listing copy.

**One-line pitch (film only):** "Parcel tracking for orders that have no tracking number."

**One-line product:** Arrivals keeps every open purchase order's three dates current (Needed, Promised, Expected). It asks suppliers by email, reads their replies, and checks each promise against that supplier's record. The buyer only gets the POs that will hurt a job.

The submission texts are in `submission/`:
- DEVPOST.md;
- JUDGE-INSTALL.md;
- DEMO-SCRIPT.md;
- ARCHITECTURE.md.

## Stage 1 (pass/fail)
Arrivals is a Forge app (nodejs24.x, UI Kit). It integrates:
- **Jira Service Management:** requests, customers, organizations, the email channel, a queue page, statuses and an SLA;
- **Jira:** issue properties indexed for JQL, assignment and comments;
- **Forge LLM**;
- **Rovo:** an agent and actions;
- **MCP**.

It installs from a link and sets itself up from one page.

## Stage 2

### 1. Technological implementation: "genuine, working, non-trivial, not a single hardcoded path"
What a judge sees or does:
- Installs, clicks **Set up sample project**, and in about a minute gets a working JSM project. It has suppliers (organizations and customers), 14 POs at different stages, and **real receipt history** (BPI 2019).
- Adds **any** supplier reply with **Add supplier update** (or by email, when the site's outgoing mail is on). Within seconds the line updates: the date, ship or dock, quantities and splits, each with the supplier's words quoted.
- Reads the **measured evaluation** in the README. Sonnet 5.5 read 72 of 72 labelled replies correctly, with 0 harmful errors: 48 cases in 16 styles, plus 24 held-out cases written by a different agent. Haiku 5.5 got 46/72.

Why it scores:
- Every step is real platform work:
  - the JSM email channel and the comment trigger;
  - Forge LLM extraction, where code rejects any quote not found verbatim;
  - an issue property indexed for JQL;
  - an expected-date model from each supplier's record;
  - an hourly agent loop on an async queue;
  - offline user impersonation, so questions go out as the buyer;
  - assignment as the hand-off;
  - one engine shared by the UI, Rovo and MCP.
- Failures are handled and visible:
  - a failed or capped reading goes to the buyer with the reason;
  - an ambiguous reply goes to the buyer;
  - the admin page warns when the buyer is missing from the service team;
  - a project name that is already taken gets the key appended;
  - a per-PO lock stops concurrent writes.

### 2. Design: "complete, coherent product, not a proof of concept"
What a judge sees or does:
- Three surfaces in Jira, all UI Kit with Atlassian Design System components:
  1. the **Arrivals** panel on each PO request, with a lozenge such as "4 working days late" while collapsed;
  2. the **Arrivals** list (a JSM queue page), a live version of the buyer's open-PO spreadsheet;
  3. the **Arrivals setup** page.
- The buyer's decisions use JSM's own **Assigned to me** queue.
- Empty, loading and error states are written for a first-time user. Every AI change shows its source sentence and has **Undo**.

Why it scores: the first screen answers the buyer's question ("which POs will hurt a job?"), and there is no AI theatre.

### 3. Potential impact: "credible, specific, real audience"
What a judge sees or hears:
- A named role, the buyer or buyer-planner at a mid-size manufacturer. Real quotes, for example "100 emails a day" and "it almost seems like there ought to be three dates" (USER.md, with links).
- Job ads that list this exact duty (USER.md §1).
- A real-data fact from a paint manufacturer's purchasing log: only **24.1%** of 120,128 goods order lines ever had a supplier confirmation recorded.

We have not measured time saved with real buyers, and we claim no "% faster". The numbers we show are the reading evaluation and the BPI 2019 facts.

### 4. Innovation: "different from existing concepts"
Reading supplier email with AI already exists (SourceDay, Lio, Didero, Dynamics 365; see `research/market.md`), and so does predicting arrival from supplier history. We don't claim either as new. What is new is **who does the work, and when**:
1. **Expected, not promised.** Arrivals keeps every promise in the supplier's own words. Each expected date says in one sentence how that supplier's record moved it. This answers the Epicor user's "three dates" wish and the "updating the date erases the evidence" problem.
2. **Ahead of time, by risk.** Re-checks reach suppliers whose promises slip earlier than those who keep them (7 vs 3 working days before the date). Reliable suppliers get fewer emails, not more.
3. **The agent works in the open, and you can take over at any moment.** All chasing happens in the JSM request thread the team already sees. The buyer takes over by simply replying to the supplier; Arrivals notices and steps back. **Hand back to Arrivals** resumes.
4. **Status reaches people without the buyer relaying it.** Planners ask Rovo, or their own AI through MCP: "Will the tins for filling run FR-2201 make it?"

### 5. Presentation: "end-to-end video; problem, who, why; easy to follow"
- A story-first film of about 2:57 (`submission/DEMO-SCRIPT.md`). It follows a buyer at a paint plant on a Monday morning, and the hero PO, from the supplier's reply to the hand back, in the first two minutes. Then Rovo, then 12 s of a real MCP client (Claude Code) calling `late-lines`.
- A real emailed reply needs the site's outgoing mail on. Otherwise the film uses the phone path (BLOCKERS.md).
- Every number on screen is measured or cited.

## Bonus write-ups (final text in `submission/DEVPOST.md`, MCP first)
- **Best MCP (lead):** six actions through `rovo:mcp`, plus the open `SKILL.md`.
  - The skill teaches any MCP client the buyer's vocabulary (Needed, Promised, Expected; ship vs dock) and when the write tools may be used.
  - `ask-supplier-now` works only for the buyer or the project's service team. It writes as the person who asked, and the PO's log names them and the channel.
  - Proof: an outside MCP client (MCP TypeScript SDK, OAuth 2.1) called read and write tools on the production install, with the `forge logs` lines (`proof/mcp.txt`). Four of those lines are pasted into the Devpost write-up.
- **Best Agents (second):** one Rovo agent, "Arrivals", with the same six actions:
  - Four read: `late-lines`, `arriving`, `po-status` and `supplier-record`.
  - Two write: `log-supplier-update` (CREATE) and `ask-supplier-now` (TRIGGER). Rovo showed its confirmation card for `log-supplier-update` on the development build. Agents run by Automation rules can't call write actions, by Atlassian's rule.

  The actions share the engine with the UI, so the agent is not a chat wrapper. Proof: `forge logs` lines for the production read call and the development write call (`proof/rovo-agent.txt`).
