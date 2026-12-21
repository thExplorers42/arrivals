# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 6 (test hard) and 8 (submission kit) in progress. Phase 5 build and the phase 7 UI pass are done, checked in real Jira. Done since the last update: the golden journey re-run on fresh sample data, the held-out eval, Rovo chat proof, MCP proof, and the Supplier reply SLA. Still to do: the fresh-install test, the rest of the submission kit, DONE.md.

**New since 06:45 UTC (2026-12-21)**
- **Rovo agent in real Rovo chat (Best Agents proof):** Change agent › Arrivals; "What's late or at risk for the next 10 working days?" answered the 6 lines with dates, quotes and who handles each; "How reliable is Hollis Can Co.?" answered from the supplier record. `forge logs` lines are in `proof/rovo-agent.txt`.
- **MCP from an outside client (Best MCP proof):** the coordinator enabled tools in admin; an MCP SDK client signed in over OAuth, listed 6 tools and called `late-lines` and `po-status` (`proof/mcp.txt`, with `forge logs` lines naming the caller).
- **Held-out eval:** 24 new replies written by a separate agent. Sonnet scored 24/24 with 0 harmful; Haiku 16/24 with 1 harmful (`eval/RESULTS.md`).
- **Golden journey on fresh sample data (SDL-46):** the reply split line 10. Arrivals read it back as the buyer and asked about line 20 (lids), then handed the PO to the buyer as 4 working days late, quoting the late half. Real-Jira checks: the panel shows only on PO requests (not on SQE-1), and the Supplier reply SLA replaces the template SLAs.
- Fixes: the hand-off note quotes the words that made the line late; the why sentence reads "said it arrives at your dock"; the supplier record says the same thing in Rovo and in the panel; each Rovo/MCP call logs its caller. 23 unit tests; dev version 3.27.0.

**What works (tested on the demo site, 2026-12-21)**
- Engine (`app/src/core/`): dates with plant closed days, expected-date model (promise + transit + the supplier's promise record, or order history), extraction checks, rules, email templates. 16 unit tests pass (`cd app && npm test`).
- Model choice by measurement: 48-case labelled eval (`eval/`). Sonnet 5.5 scored 48/48 with 0 harmful; Haiku 5.5 scored 30/48 with 2 harmful. The default model is Sonnet.
- Setup on project **SDL**: project, "Delivery follow-up" request type, 6 sample suppliers (organizations + customers at plus-addressed demo emails, real BPI history), and 14 sample POs (SDL-15..28). Re-runnable. "Reset sample" deletes and recreates them and restores the suppliers' records.
- Agent step (`runAgent`) on all 14 POs: asks, rechecks, hands off and closes as expected. Emails go out as the buyer with a disclosure footer.
- **Real comment trigger proven end to end.** A supplier reply posted through the normal REST API (not the app) on a self-test PO in SDL2 led to: trigger → Sonnet read (3.6 s) → PO updated → one email reading back what was noted and asking about the undated line → hand-off note to the buyer ("the late date is your call").
- Buyer decisions: accept, handle, hand back, receive and undo (receipts can be undone, and what they taught is forgotten).
- All 6 Rovo/MCP actions run correctly through the dev trigger: late lines, PO status (by key, number or last digits), supplier record, arriving, log supplier update (phone note → read-back email), and ask supplier now.
- Panel, queue and actions recompute risk as of today when they read a PO.
- `forge lint` is clean. Deployed to development; the version number moves with each deploy.

- **Update from an open-PO report** (queue page button): paste from Excel or upload a CSV/TSV (SAP ME2N column names or generic ones; European or US dates and numbers). A preview lists new POs, new suppliers, need/quantity/receipt changes and tracked POs missing from the report; Apply runs in time-boxed steps. Proven on the site with the built-in sample report: 3 new POs (one from a new supplier), 2 changes, applied in one step. `core/report.js` has 6 unit tests (22 tests in total).
- **UI pass, checked in the real signed-in Safari window** (shots in `.dev/ui/real/before|after/`): the Arrivals panel fits the 320 px column (status lozenge, headline, plain sub-line, a "who is handling this" box with the live next step, sentence rows per line, supplier record, activity with undo); the collapsed panel reads "Arrivals · Delivery dates · <status>"; the queue page has Needs you / At risk / All open / All tabs; the admin page shows setup, sending, suppliers and a "Start the sample again" card. Duplicate page headings removed.
- Fresh-install bug fixed: setup read settings before they existed.
- Local UI preview: `scripts/shoot-ui.sh --capture` captures real resolver output from the site and renders all 17 screen states with the real UI Kit code (Atlaskit host, headless Chrome). It found and fixed one crash (expedite draft failing to load).
- Screens and the dev trigger share one payload module (`app/src/payloads.js`), so what the preview shows is what the screens get.

**Next**
1. Finish the real-browser pass: panel, queue and redirect screenshots; one Rovo write ("Hollis just called…") for a "via Rovo agent" log line.
2. Fresh install as a judge would do it (uninstall, install, admin page › sample project), then the golden journey on it.
3. Submission kit: README (diagrams done), JUDGE-INSTALL.md, DEVPOST.md, DEMO-SCRIPT.md, production manifest check. Then DONE.md.

**Waiting on humans (BLOCKERS.md):** inbox check of the emails suppliers get; the video; install-link sharing and Devpost. (Rovo chat and MCP proof are done; MCP tools are enabled.)

**Dev tools:** `scripts/dev.sh '<json>' [jq]` drives the dev-run trigger as the admin (setup, runAgent, reply, customerComment, selfTestPO, decide, panel, queue, admin, expediteDraft, action, resetSample). `scripts/site.sh` is the REST helper. Both redact the site host and email. Their state (trigger URLs, dev token, admin id) lives in the git-ignored `.dev/` folder.

**Buddy watch:** LVG (Leaver) was running on yog at 06:54 UTC. Move targets: yog → shi → mon (never vik or sau).

_Updated 2026-12-21 07:25 UTC. This thread runs on the mon account (moved from sau at its limit)._
