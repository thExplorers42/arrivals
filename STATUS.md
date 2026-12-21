# STATUS: supplier-deliveries ("Arrivals")

**Phase:** done (DONE.md). The build, the UI pass, the production proof and the submission kit are complete. What is left needs a person (BLOCKERS.md).

**Production (what judges install)**
- The production build is installed on the demo site: major version 2, now **2.14.0** (the final review's fixes, the quota handling, the agent-permission check, then sample statuses). The development install is gone.
  - `scripts/prod-manifest.sh --deploy` deploys without the development web triggers.
  - `forge lint` is clean on both manifests.
  - `forge eligibility -e production` says 2.14.0 is eligible for Runs on Atlassian.
- MCP tools are switched on for the production install. Deploying keeps the switch on; only a reinstall resets it, so **don't reinstall**.
- Proof, all on the production build (`proof/`):
  - a fresh install set up from the admin page;
  - the golden journey and its second half (expedite, good news, hand back);
  - statuses and the SLA for each kind of message;
  - Rovo chat;
  - an outside MCP client calling read and write tools, including Ask now on 2.12.0 with the caller named.
- The sample on SDL is fresh, from Start the sample again at 12:29 UTC on 21 Dec: SDL-102 to SDL-115, hero SDL-102 (PO 4500018342), untouched. It is ready to film today; on another day, run **Start the sample again** first so the dates are relative to that day.

**Submission kit (`submission/`)**
- README.md (repo root): the user-flow and architecture diagrams, screens, measured results, proof links, and setup from source.
- JUDGE-INSTALL.md: install, sample setup, the journey, Rovo, MCP (including the admin switch), real email, own project, the optional SLA.
- DEVPOST.md: every field, both bonus write-ups, and a gallery order with captions.
- DEMO-SCRIPT.md: a 2:57 story-first film with a 12 s MCP beat (Claude Code), a runbook, and a phone fallback while outgoing mail is off.
- ARCHITECTURE.md, plus `diagrams/` (Mermaid sources, PNG and SVG).
- `skills/arrivals-delivery-status/SKILL.md`: an open skill for MCP agents.
- `screens/`: 5 production screenshots, cropped clean. `arrivals-list.png` and `po-request.png` show the old "4 days late" lozenge; re-shoot them after Start the sample again, in the filming pass.

**Category:** Apps for Business Teams (coordinator's decision). Bonus prizes: Best MCP (lead), Best Agents.

**Forge LLM quota:** one judge run makes 3 readings (5 with the optional steps), at $0.006–0.010 each, against $1 an hour shared by every installation, so about 20 full runs fit in one hour. A quota error isn't retried, and the buyer is told (2.13.0; DECISIONS 49).

**Checks (21 Dec 2026, 10:45–11:25 UTC)**
- `npm test`: 37 of 37 pass, including the Ask now refusal path on the real code (`test/guards.test.mjs`).
- `forge lint` (dev and prod manifests): "No issues found".
- Mermaid: all 7 diagrams in README, ARCHITECTURE and DEVPOST render.
- `forge eligibility -e production`: 2.14.0 eligible.
- ignoreSelf check (12:00–12:30, by hand on production): the comment trigger skips everything Arrivals does itself and still processes a person's comment on a request Arrivals created and moved. Setup now also leaves sample requests in the statuses the live flow would (DECISIONS 51–52, proof/golden-journey.txt §6).
- Not tested live: Ask now's refusal for someone outside the buyer and service team (one account on the site); unit tests cover it, and BLOCKERS §2 has the live check.

**Waiting on humans (BLOCKERS.md)**
- Outgoing mail is off site-wide, which is needed for the mailbox check and the film's email scenes.
- The video.
- Sharing the install link.
- The Devpost form.

**Dev tools**
- `scripts/site.sh` (REST; redacts host and email).
- `scripts/prod-manifest.sh --deploy`.
- `apps/tools/mcp-client/client.mjs` (MCP).
- `scripts/dev.sh` needs a development install, which was removed for the fresh-install test.

_Updated 2026-12-21 12:35 UTC (yog account)._
