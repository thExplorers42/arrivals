# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 5 (build), backend working end to end on the demo site. Phases 1–4 are done: USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md.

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

- Local UI preview: `scripts/shoot-ui.sh --capture` captures real resolver output from the site and renders all 17 screen states with the real UI Kit code (Atlaskit host, headless Chrome). It found and fixed one crash (expedite draft failing to load).
- Screens and the dev trigger share one payload module (`app/src/payloads.js`), so what the preview shows is what the screens get.

**Next**
1. Real-browser check of the three screens in the signed-in Safari window (`../tools/look`, `js`, `shot`); keep before/after shots in `.dev/ui/`.
2. A UI/UX pass on the three screens.
3. CSV import ("Update from open-PO report") on the admin page.
4. Hard testing: a fresh install path, and a held-out eval rerun.
5. Submission kit: README (user-flow Mermaid diagram at the top, architecture diagram in "How it works", both render-checked, PNG exports), judge install steps (including enabling MCP tools), Devpost text with the same diagrams, a 3-minute demo script, and a production manifest with no web triggers.

**Waiting on humans (BLOCKERS.md):** inbox check of the emails suppliers get; Rovo chat and MCP proof in `forge logs` (needs a signed-in user); video; enabling MCP tools in admin.

**Dev tools:** `scripts/dev.sh '<json>' [jq]` drives the dev-run trigger as the admin (setup, runAgent, reply, customerComment, selfTestPO, decide, panel, queue, admin, expediteDraft, action, resetSample). `scripts/site.sh` is the REST helper. Both redact the site host and email. Their state (trigger URLs, dev token, admin id) lives in the git-ignored `.dev/` folder.

**Buddy watch:** LVG (Leaver) was running at 05:38 UTC; the coordinator is moving it from vik (retired) to yog. Next check about 06:25 UTC. Move targets in order: shi, yog, mon, sau.

_Updated 2026-12-21 05:40 UTC. This thread now runs on the sau account (shi hit its limit at about 05:30 UTC)._
