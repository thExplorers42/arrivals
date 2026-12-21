# DONE: Arrivals (supplier-deliveries)

The definition of done in SHARED-BRIEF §7 is met, as of 21 Dec 2026, 10:00 UTC, and re-checked at 10:50 UTC after the final review's fixes, at 11:30 UTC after the Forge LLM quota count and the Ask now refusal tests, and at 12:35 UTC after the ignoreSelf check (below). The production build that judges install, **2.14.0**, is on the demo site. It runs the golden journey, and its Rovo agent and MCP tools work, with `forge logs` lines for each. The submission kit is drafted. What is left needs a person: see "Human steps left" below.

**21 Dec 2026, 16:58 UTC:** the end-to-end usage guide, [USAGE-E2E.md](USAGE-E2E.md), is written from a walk on the production install (16:08–16:58 UTC) and linked from the README. Steps not repeated in that walk are marked "not re-checked today". The sample was started again at the end, so the demo site is at its starting state.

## Definition of done, item by item

| Item | Evidence |
|---|---|
| A fresh install on the demo site runs the golden journey without errors | `proof/golden-journey.txt` §1. Production was installed fresh at 07:42 UTC and set up from the admin page. The first run found a project-name clash, which was fixed in the next build; the second run finished setup in about 50 s. The journey then ran through the real panel; `forge logs` shows the reply read in 3.3 s. §2–3b repeat it on the restarted sample (SDL-74, 09:02), then run the second half: expedite, the supplier's good news, hand back. The last step was re-checked on 2.11.0 at 09:47 ("All 2 open lines expected before they're needed"). |
| `forge lint` clean | "No issues found" for the development manifest and for the production manifest (`scripts/prod-manifest.sh`, swapped in and linted), at about 09:50 UTC, and again at 10:47 UTC. Every production deploy (2.8.0 to 2.14.0) also linted clean. |
| Every bonus target works, with proof in forge logs | **Best MCP (lead):** `proof/mcp.txt`. On production at 08:14, an outside client (OAuth 2.1) listed 6 tools and called the read tools. At 09:10–09:13 it called both write tools, logged as `called … via MCP or another client`. On 2.12.0 at 10:39 it read the supplier record (one median) and ran Ask now, logged as `action ask-supplier-now {"action":"recheck","by":"buyer","via":"mcp"}`. `proof/golden-journey.txt` §3b adds the MCP calls at 09:38 and 09:47. **Best Agents:** `proof/rovo-agent.txt`. On production at 08:13 UTC, Rovo chat answered "Will the tins for filling run FR-2201 make it?", logged as `called late-lines via Rovo agent`. The write action with Rovo's "Please review" card ran on the development build; on production the same write ran through MCP. |
| UI pass complete | Panel, list and setup page in Jira, UI Kit with Atlassian Design System components. They were fixed for Jira's 320 px right column (DECISIONS.md 30–33). Five production screenshots are in `submission/screens/`. |
| Submission kit drafted | See the next section. |

## The submission kit

- **README.md:** user-flow diagram at the top and architecture diagram in "How it works" (Mermaid). Also the screens, the measured results, the proof links, and runnable setup from source.
- **`submission/JUDGE-INSTALL.md`:** install, the sample, the journey step by step, Rovo, MCP (with the admin switch and the endpoint), real email, own project, the optional SLA, start again or clean up, troubleshooting.
- **`submission/DEVPOST.md`:** every field (*(human)* where a person fills it). It covers features, the technology requirement, both bonus write-ups, challenges, and what's next. It also gives the gallery order and captions, and the diagrams to insert as PNGs.
- **`submission/DEMO-SCRIPT.md`:** a 2:57 story-first film, with beats and shots, a recording runbook, disclosures and sources. Beat 9b shows a real MCP client (Claude Code) for 12 s. If outgoing mail stays off, the film uses the phone path.
- **`submission/ARCHITECTURE.md`**, plus **`submission/diagrams/`**: the Mermaid sources and their PNG and SVG exports (user flow, architecture, the reply sequence).
- **`submission/skills/arrivals-delivery-status/SKILL.md`:** an open skill (MIT) for third-party MCP agents.

## Commands run and results (21 Dec 2026, UTC)

| When | Command | Result |
|---|---|---|
| 07:40 onward | `scripts/prod-manifest.sh --deploy` (each production build up to 2.12.0, deployed at 10:36) | Each deploy: lint "No issues found", development manifest restored |
| 09:46–09:47 | `node apps/tools/mcp-client/client.mjs <endpoint> call po-status / log-supplier-update` (hero PO) | "good news, coil came in early, all 4000 tins and the lids ship tomorrow" → both lines "ships Tue 22 Dec", expected Mon 28 Dec, on track; `read reply … "ms":3740 … "statements":2` |
| 09:45–09:56 | `forge logs -e production --since 1h` | The last hour's MCP calls, each with its caller (quoted in `proof/`; the 08:13 Rovo and 08:14 MCP lines were pulled earlier) |
| 09:45–09:56 | `cd app && npm test` | 28 of 28 pass |
| 09:45–09:56 | `forge lint` (development and production manifests) | "No issues found" |
| 09:45–09:56 | `npx -y @mermaid-js/mermaid-cli` on README, ARCHITECTURE and DEVPOST | All 7 diagrams render. This caught a ";" that broke the sequence diagram on GitHub; now fixed. |
| 09:45–09:56 | `forge eligibility -e production` | "The version of your app [2.11.0] that's deployed to [production] is eligible for the Runs on Atlassian program." |
| 10:39 | MCP client: `call supplier-record {"supplier":"Hollis"}`, `call ask-supplier-now {"po":"SDL-84"}` (2.12.0) | "Kept 3 of their last 9 promises; at the median their promises run 3 days late"; Ask now → `"reason":"Checked now by <the signed-in buyer> via an AI assistant"` (proof/mcp.txt) |
| 12:00–12:35 | By hand in the shared browser: Start the sample again, Ask now on SDL-92, a public buyer reply, Hand back; deploy 2.14.0; Start the sample again; `forge logs` | The comment trigger ran only for the person's reply (12:03:19), never for Arrivals' own requests, notes, question or status moves; 37 of 37 tests pass; lint "No issues found", 2.14.0 eligible; new sample statuses as the live flow would leave them (proof/golden-journey.txt §6) |
| 11:15–11:25 | `npm test`; `scripts/prod-manifest.sh --deploy` (2.13.0); MCP `call ask-supplier-now {"po":"SDL-84"}`; `forge logs` ("read reply" lines) | 36 of 36 pass (7 new: the Ask now refusal path and the quota handling, on the real code with Jira and Forge LLM stubbed); lint "No issues found", "[2.13.0] … is eligible for the Runs on Atlassian program"; the buyer's Ask now still works (`"by":"buyer","via":"mcp"`); today's 6 readings cost $0.0064–0.0098 each |
| 10:45–10:48 | `cd app && npm test`; `forge lint` (both manifests); `forge eligibility -e production` | 29 of 29 pass; "No issues found" twice; "[2.12.0] … is eligible for the Runs on Atlassian program". The regenerated production manifest is identical to the one deployed as 2.12.0. |

Earlier measurements, with their own files:
- `eval/RESULTS.md`: Sonnet 5.5 read 72 of 72 replies correctly, with 0 harmful errors. Haiku 5.5 got 46 of 72.
- `DATA.md`: the BPI 2019 facts.
- `proof/golden-journey.txt` §4: statuses and the SLA for each kind of message.

## State of the demo site

- **Production 2.14.0** is installed. The development install was removed.
- The MCP switch is **on** for the production install. A reinstall turns it off, so don't reinstall.
- The sample project **SDL** is fresh: Start the sample again ran at 12:29 UTC on 21 Dec (SDL-102 to SDL-115; the hero is SDL-102, untouched).
  - **On any other day, run Jira settings › Apps › Arrivals setup › Start the sample again before filming**, so the dates are relative to the recording day.
- Only our keys were used: SDL, and SDL2 for scratch.

## Human steps left (exact steps in BLOCKERS.md)

1. **Outgoing mail (site owner or coordinator).** It is off site-wide on the demo site: a provisioning bot turned it off on 17 Dec. Decide whether to turn it on. It is needed for steps 2 and 3, but not for judging.
2. **Mailbox check** (needs step 1). What a supplier receives, the sender name, and a reply landing on the request.
3. **Record the film** (`submission/DEMO-SCRIPT.md`). Start the sample again first. With mail off, use the phone path the runbook describes. In the same pass, re-shoot `submission/screens/arrivals-list.png` and `po-request.png`: they show the old "4 days late" lozenge (now "4 working days late") and the hero before its save.
4. **Share the install link** for the production environment (developer console › Arrivals › Distribution). BLOCKERS.md lists what the app stores, for the form.
5. **Fill in Devpost** from `submission/DEVPOST.md`: video link, install link, repository if published, gallery images. Review the "AI assistance" paragraph.
6. Optional: a Marketplace listing.

## After the final review (REVIEW-FINAL.md), 10:20–10:50 UTC

- Category moved to **Apps for Business Teams** (coordinator's decision); bonus order MCP first, then Agents. README, DEVPOST and JUDGING-PLAN updated.
- Lateness lozenges say **working days**, the unit the dates use. The supplier record now gives the same median that moves Expected (3 days for Hollis), in the panel, Rovo and MCP.
- Ask now (panel, Rovo, MCP) is limited to the buyer or the project's service team, writes from the person who asked, and the log names them.
- Doc claims corrected: the Rovo write ran on the development build; the 48 labelled replies were written by an AI agent; sample dates are relative to the setup day; each bonus write-up quotes real `forge logs` lines.
- Film: beat 3 now says "never had a supplier confirmation recorded", and beat 9b adds Claude Code calling `late-lines` through the MCP server.

## The ignoreSelf check (SHARED-BRIEF update), 12:00–12:35 UTC

- The comment trigger keeps `ignoreSelf`. Every Arrivals action does its own work: setup writes the PO state directly, and Ask now, expedite, and updates added in the panel, Rovo or MCP run their step inline. So the trigger only needs comments written by people.
- Walked by hand on production: Start the sample again (14 requests), Ask now on a never-asked PO (a question posted as the buyer, status moved to Waiting for customer), then a public reply typed by the buyer. The trigger ran only for that reply (`comment {"issueKey":"SDL-92",…,"authorType":"atlassian"}`, 2 s later), and the PO went to the buyer. Hand back returned it. DECISIONS 51.
- Found and fixed (2.14.0): new sample requests all started in Waiting for support. They now start where the live flow would leave them: 4 waiting for the supplier (including the hero), the received one resolved. Checked with another Start the sample again. DECISIONS 52.
- Not testable here: a supplier's emailed reply (outgoing mail is off). It is a customer's comment, so `ignoreSelf` keeps it, and it goes through the same trigger and filter.

## Forge LLM quota (SHARED-BRIEF update), 11:00–11:30 UTC

- The quota is about $1 an hour for the app, shared by every installation. Reading a supplier's words is Arrivals' only Forge LLM call. The sample is seeded from stored readings, and the hourly agent and all emails use templates.
- One judge run makes 3 readings (Tom's reply, the good news, the Rovo write), or 5 with the optional MCP write and real email. Today's 6 production readings cost $0.0064–0.0098 each, so a run costs 3–5 cents, and $1 covers about 20 full runs in one clock hour.
- 2.13.0 no longer retries a quota error, and tells the buyer the reply wasn't read (JUDGE-INSTALL troubleshooting). BLOCKERS §3 has the billing check for the developer account. DECISIONS 49.
- "Service team" for Ask now now means JSM's agent permission, so agents added through a group aren't refused. DECISIONS 50.

## Limits we know about (also stated in the docs)

- One buyer per installation.
- JSM shows the Arrivals queue page in every service project, because queue pages can't take display conditions. In other projects, it says where Arrivals runs, with a link.
- Real email can't leave this demo site while outgoing mail is off. The reply path was proven with phone updates through the panel, Rovo and MCP, which run the same pipeline as an emailed reply. A real emailed reply was not proven on this site.
- The project-name-clash fix has not run live: we may not create projects outside our keys. The error it handles is the one logged at 07:48.
- Actions read Jira as the person asking (`asUser`). We did not test them with a restricted user.
- Ask now refuses anyone who is neither the buyer nor an agent in the project (JSM's agent permission). Only the allowed path ran live (the buyer, over MCP). The refusal runs in unit tests on the real action code; it was not run live, because the demo site has one account (BLOCKERS §2 has the check).
- The Rovo write action (with Rovo's confirmation card) ran on the development build. On production the same action ran through MCP; the docs say so.
