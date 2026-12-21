# JUDGING-PLAN.md

**Category:** Apps for Specialized Industries (manufacturing).
**Bonus targets:** Best Agents (a `rovo:agent` plus reusable `action` modules that other agents can call) and Best app with Atlassian MCP (`rovo:mcp` exposing the same actions, plus an open `skill.md` for third-party agents). Marketplace: the listing copy and privacy/security answers are prepared; submitting is a human step. Teamwork Graph is not targeted, because it isn't natural here.

**One-line pitch (video only):** "Parcel tracking for orders that have no tracking number."
**One-line product:** Arrivals keeps every open purchase order's three dates current (Needed, Promised, Expected) by asking suppliers by email, reading their replies, and checking each promise against that supplier's record. The buyer only gets the POs that will hurt a job.

## Stage 1 (pass/fail)
Forge app (manifest, nodejs24.x, UI Kit) integrating Jira Service Management (requests, customers, organizations, email channel, queues), Jira (issue properties indexed for JQL, assignment, comments), Rovo (agent and actions) and MCP. It installs from a link and sets itself up from one page.

## Stage 2

### 1. Technological implementation: "genuine, working, non-trivial, not a single hardcoded path"
What a judge sees or does:
- Installs, clicks **Set up sample project**, and gets a working JSM project with suppliers (organizations and customers), POs and **real receipt history** (BPI 2019) in under a minute.
- Pastes **any** supplier reply into a request ("Add a reply received elsewhere"), or emails one. Within seconds the line updates: the date, whether it's a ship or dock date, quantities and splits, with the sentence quoted.
- A **measured evaluation** in the README: N labelled supplier replies in 10+ real-world styles (terse, ship vs dock, split, vague, no date, slipped again, forwarded chain, non-English), the share extracted correctly, and the share correctly handed to a human.

Why it scores:
- Every step is real platform work:
  - the JSM email channel and comment trigger;
  - Forge LLM extraction, where code rejects any quote not found verbatim in the message;
  - an issue property indexed for JQL;
  - a statistical expected-date model from receipt history;
  - a scheduled agent loop that uses offline user impersonation, so follow-ups go out as the buyer;
  - assignment as the hand-off;
  - one engine shared by the UI, Rovo and MCP.
- Errors are handled visibly: LLM quota, ambiguous replies, missing permissions, a customer without email.

### 2. Design: "complete, coherent product, not a proof of concept"
What a judge sees or does:
- Three native surfaces, nothing invented:
  1. the **Delivery** context panel on each request, with a lozenge such as "3 days late" or "On track" while collapsed;
  2. the **Arrivals** queue page, a live version of the buyer's open-PO spreadsheet;
  3. a **setup page**.
- The buyer's decisions use JSM's own **Assigned to me** queue.
- Empty, loading and error states are written for a first-time user. Every AI change shows its source sentence and has **Undo**.

Why it scores: a first screen that answers the buyer's question ("which POs will hurt a job?"), Atlassian Design System components, and no AI theatre.

### 3. Potential impact: "credible, specific, real audience"
What a judge sees or hears:
- A named role (buyer / buyer-planner at a mid-size manufacturer) and real quotes, for example "100 emails a day" and "it almost seems like there ought to be three dates".
- Job ads that list this exact duty.
- A real-data fact from a paint manufacturer's purchasing log: only **24.1%** of 120,128 goods order lines ever had a supplier confirmation recorded.
- A before and after **measured in the demo**: how many POs the agent handled without the buyer, how many emails the buyer didn't write, and how many lines reached the buyer and why.

Why it scores: the problem, the user and the proof are specific and sourced. We claim no invented "% faster".

### 4. Innovation: "different from existing concepts"
Reading supplier email with AI already exists (SourceDay, Lio, Didero, Dynamics 365; see `research/market.md`). We don't claim it as new. What is new is **who does the work, and when**:
1. **Expected, not promised.** Arrivals keeps every promise verbatim and measures each supplier's record of keeping them. The date it shows is what history says will happen. This answers the Epicor user's "three dates" wish and the "updating the date erases the evidence" problem.
2. **Ahead of time, by risk.** Re-checks go to the suppliers whose promises slip, earlier the worse their record. Reliable suppliers are left alone, so suppliers get fewer emails, not more.
3. **The agent works in the open, and you can take over at any moment.** All chasing happens in the JSM request thread the team can already see. The buyer takes over by simply replying to the supplier; Arrivals notices and steps back. Assigning the PO back hands it back. This is the Skydive idea applied to supplier follow-up.
4. **Status reaches people without the buyer relaying it.** Planners ask Rovo, or their own AI through MCP: "What's late for next week's filling?"

### 5. Presentation: "end-to-end video; problem, who, why; easy to follow"
- A story-first 3-minute video. Dana, a buyer at a paint plant: the 5-litre tins for Thursday's filling run. The golden journey runs live in the first two minutes, including a real emailed supplier reply. Then Rovo and MCP. Then the architecture.
- Every number on screen is measured or cited.

## Bonus write-ups (draft headings)
- **Best Agents:** one Rovo agent, "Arrivals", with six reusable actions, three of them write actions behind confirmation. Any Rovo agent or Automation rule can call them. The actions share the engine with the UI, so the agent is not a chat wrapper. Proof: `forge logs` lines for each action, invoked from Rovo chat.
- **Best MCP:** the same actions exposed through `rovo:mcp`, with a `skill.md` that teaches any MCP client the buyer's vocabulary (promise vs expected, ship vs dock). Proof: Claude or another MCP client calling `arrivals-late-lines` on the demo site, plus the logs.
