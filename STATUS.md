# STATUS: supplier-deliveries ("Arrivals")

**DONE.** **Phase:** done (DONE.md). The build, the UI pass, the production proof, the submission kit and the end-to-end usage guide ([USAGE-E2E.md](USAGE-E2E.md), linked from the README, 21 Dec 16:08–16:58 UTC) are complete. What is left needs a person (BLOCKERS.md).

**Production (what judges install)**
- The production build is installed on the demo site: major version 2, now **2.32.0** (the UI upgrade, the polish pass and `check-promise`: [UI-UPGRADE.md](UI-UPGRADE.md), before/after in `submission/ui-upgrade/`). The development install is gone.
  - `scripts/prod-manifest.sh --deploy` deploys without the development web triggers.
  - `forge lint` is clean on both manifests.
  - `forge eligibility -e production` says 2.32.0 is eligible for Runs on Atlassian.
- MCP tools are switched on for the production install. Deploying keeps the switch on; only a reinstall resets it, so **don't reinstall**.
- Proof, all on the production build (`proof/`):
  - a fresh install set up from the admin page;
  - the golden journey and its second half (expedite, good news, hand back);
  - statuses and the SLA for each kind of message;
  - Rovo chat;
  - an outside MCP client calling read and write tools, including Ask now on 2.12.0 with the caller named.
- The sample on SDL is fresh, from Reset example data at 01:36 UTC on 22 Dec: SDL-242 on, hero SDL-242 (PO 4500018342), untouched. It is ready to film today; on another day, run **Reset example data** first so the dates are relative to that day.

**Submission kit (`submission/`)**
- README.md (repo root): the user-flow and architecture diagrams, screens, measured results, proof links, and setup from source.
- JUDGE-INSTALL.md: install, sample setup, the journey, Rovo, MCP (including the admin switch), real email, own project, the optional SLA.
- DEVPOST.md: every field, both bonus write-ups, and a gallery order with captions.
- SHOOT-SCRIPT.md: what the user films from (about 2:51; both MCP shots end by 0:57), with the props in `shoot-props/` and a table of dates per filming day.
- THEME.md: the app's colours, font and shape rules. Every diagram, gallery image, thumbnail and film card follows it; `tools/theme/render.mjs` redraws them.
- DEMO-SCRIPT.md: the earlier story brief, a 2:57 story-first film with a 12 s MCP beat (Claude Code), a runbook, and a phone fallback while outgoing mail is off.
- ARCHITECTURE.md, plus `diagrams/` (Mermaid sources, PNG and SVG).
- `skills/arrivals/SKILL.md`: an open skill for MCP agents.
- `screens/`: 5 production screenshots, cropped clean.

**Category:** Apps for Business Teams (coordinator's decision). Bonus: Best app with Atlassian MCP (the one choice). Proof: `submission/proof/mcp-agent-transcript.md`.

**Forge LLM quota:** one judge run makes 3 readings (5 with the optional steps), at $0.006–0.010 each, against $1 an hour shared by every installation, so about 20 full runs fit in one hour. A quota error isn't retried, and the buyer is told (2.13.0; DECISIONS 49).

**Checks (21 Dec 2026, 10:45–11:25 UTC)**
- `npm test`: 51 of 51 pass (22 Dec), including the Ask now refusal path on the real code (`test/guards.test.mjs`).
- `forge lint` (dev and prod manifests): "No issues found".
- Mermaid: all 7 diagrams in README, ARCHITECTURE and DEVPOST render.
- `forge eligibility -e production`: 2.32.0 eligible.
- ignoreSelf check (12:00–12:30, by hand on production): the comment trigger skips everything Arrivals does itself and still processes a person's comment on a request Arrivals created and moved. Setup now also leaves sample requests in the statuses the live flow would (DECISIONS 51–52, proof/golden-journey.txt §6).
- Claude Code's own `/mcp` sign-in works: `check-promise` and `ask-supplier-now` ran through it on 2.31.0, 22 Dec 01:34 UTC (end of `submission/proof/mcp-agent-transcript.md`).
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

**USAGE-E2E.md (21 Dec, 16:08–16:58 UTC, production 2.14.0, by hand):** Tom's reply (read in 3.4 s), the hand-off, Ask to expedite, the good news while the PO was the buyer's, Hand back, Rovo's supplier-record answer and its "Please review" card for the write (not confirmed), the hourly run's log lines and JQL counts. Not re-checked in this walk, and marked so in the doc: the open-PO report, Rovo's Confirm on production, a fresh MCP call. The shared Safari window was minimized, so new screenshots came out blank; the doc uses earlier production screenshots (two new crops in `submission/usage/`) and the gallery cards. Reset example data was run at the end, so the demo site is back at its starting state (new request keys).

_Updated 2026-12-21 16:58 UTC (yog account)._
