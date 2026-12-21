# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 8 (submission kit). The build, the UI pass and the production proof are done. Left: production screenshots for the README, JUDGE-INSTALL.md, ARCHITECTURE.md, DEVPOST.md, README refresh, then DONE.md.

**Production (what judges install)**
- The production build is installed on the demo site (major version 2; now 2.9.0). The development install is gone. `scripts/prod-manifest.sh --deploy` deploys without the development web triggers; `forge lint` is clean.
- MCP tools are switched on for the production install. Deploying new versions keeps the switch on; only a reinstall resets it, so **don't reinstall**.
- Fresh install, the judge's way (07:40–07:57 UTC): admin page › Set up sample project in about 50 s, then the golden journey through the real panel. A name clash found on the first run is fixed.
- **Golden journey on the current sample (SDL-74, 09:02 UTC):** Add supplier update (phone) › Sonnet read the reply in 3.3 s › line 10 split and expected 4 working days late › read-back as the buyer, asking about line 20 › request moved to Waiting for customer › hand-off note › PO assigned to the buyer › "Supplier reply" SLA running. `proof/golden-journey.txt`.
- **Rovo agent** answers in real Rovo chat ("Will the tins for filling run FR-2201 make it?"), `proof/rovo-agent.txt`. **MCP** from an outside client: 6 tools listed; read tools and both write tools (`ask-supplier-now`, `log-supplier-update`) called, `proof/mcp.txt`. Each call logs its caller in `forge logs`.
- Statuses and SLA line up with JSM (decisions 41–42): asks go out as the buyer and make the request wait for the supplier; read-backs and "still on track?" checks need no answer, so they come from Arrivals itself and the SLA pauses. Setup puts the buyer on the service team, and the admin page warns if they're missing.

**What works (all checked on the demo site)**
- Engine (`app/src/core/`): working-day dates with plant closed days; expected dates from the promise, transit and the supplier's record; extraction checks (every date must quote the supplier); rules; email templates. 27 unit tests pass (`cd app && npm test`).
- Reply reading by Forge LLM, measured: Sonnet 5.5 scored 48/48 and a held-out 24/24 with 0 harmful errors; Haiku 5.5 scored 30/48 and 16/24 (`eval/RESULTS.md`).
- Panel, queue page (Needs you / At risk / All open / All), admin page (setup, sending, suppliers, start the sample again), open-PO report import with preview.
- Buyer decisions: accept, I'll handle it, ask to expedite, hand back, receive, undo. Writing to the supplier in the thread takes the PO over and names the buyer.

**Next**
1. Production screenshots on the current sample (queue, hero PO, Rovo, admin), cropped clean, into `submission/screens/`.
2. `submission/JUDGE-INSTALL.md`, `submission/ARCHITECTURE.md`, `submission/DEVPOST.md`; refresh the README.
3. `DONE.md`.

**Waiting on humans (BLOCKERS.md):** outgoing mail is off site-wide on the demo site (needed for the mailbox check and the film's email scenes); the video; install-link sharing; Devpost.

**Dev tools:** `scripts/site.sh` (REST, redacts host and email), `scripts/prod-manifest.sh --deploy`, `apps/tools/mcp-client/client.mjs` (MCP), the shared browser tools in `apps/tools/`. `scripts/dev.sh` needs a development install, which was removed for the fresh-install test.

_Updated 2026-12-21 09:20 UTC. This thread runs on the yog account (moved from mon at its limit)._
