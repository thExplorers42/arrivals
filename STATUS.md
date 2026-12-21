# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 5 (build) is nearly done: backend end to end, import, and the UI pass with real-browser checks. Next: SLA cleanup on SDL, Rovo chat proof, then phase 6 (fresh install, golden journey) and the submission kit. Phases 1–4 are done: USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md.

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
1. SLAs on SDL: the template SLAs (first response 8h, resolution 24h) sit on top of every PO and will breach on week-long orders. Replace them with one "Supplier reply" SLA (starts when Arrivals writes to the supplier, stops when they answer, 2 working days) if the JSM UI allows it from the shared browser; otherwise remove them and document the step for judges.
2. Rovo chat proof through the signed-in Safari window, then `forge logs` proof. MCP still needs the admin toggle (human).
3. Phase 6: fresh install (uninstall, reinstall, set up from the admin page as a judge would), golden journey without errors, held-out eval rerun. Reset the sample at the end so descriptions use the new wording.
4. Submission kit: README (user-flow Mermaid diagram at the top, architecture diagram in "How it works", both render-checked, PNG exports), judge install steps (including enabling MCP tools), Devpost text with the same diagrams, a 3-minute demo script, and a production manifest with no web triggers. Then DONE.md.

**Waiting on humans (BLOCKERS.md):** inbox check of the emails suppliers get; Rovo chat and MCP proof in `forge logs` (needs a signed-in user); video; enabling MCP tools in admin.

**Dev tools:** `scripts/dev.sh '<json>' [jq]` drives the dev-run trigger as the admin (setup, runAgent, reply, customerComment, selfTestPO, decide, panel, queue, admin, expediteDraft, action, resetSample). `scripts/site.sh` is the REST helper. Both redact the site host and email. Their state (trigger URLs, dev token, admin id) lives in the git-ignored `.dev/` folder.

**Buddy watch:** LVG (Leaver) was running on yog at 06:20 UTC. Next check about 07:05 UTC. Move targets in order: shi, yog, mon, sau.

_Updated 2026-12-21 06:45 UTC. This thread runs on the sau account._
