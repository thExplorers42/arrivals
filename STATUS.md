# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 5 (build), backend working end to end on the demo site. Phases 1–4 are done: USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md.

**What works (tested on the demo site, 2026-12-21)**
- Engine (`app/src/core/`): dates with plant closed days, expected-date model (promise + transit + the supplier's promise record, or order history), extraction checks, rules, email templates. 16 unit tests pass (`cd app && node --test test/`).
- Model choice by measurement: 48-case labelled eval (`eval/`). Sonnet 5.5 scored 48/48 with 0 harmful; Haiku 5.5 scored 30/48 with 2 harmful. The default model is Sonnet.
- Setup on project **SDL**: project, "Delivery follow-up" request type, 6 sample suppliers (organizations + customers at plus-addressed demo emails, real BPI history), and 14 sample POs (SDL-15..28). Re-runnable. "Reset sample" deletes and recreates them and restores the suppliers' records.
- Agent step (`runAgent`) on all 14 POs: asks, rechecks, hands off and closes as expected. Emails go out as the buyer with a disclosure footer.
- **Real comment trigger proven end to end.** A supplier reply posted through the normal REST API (not the app) on a self-test PO in SDL2 led to: trigger → Sonnet read (3.6 s) → PO updated → one email reading back what was noted and asking about the undated line → hand-off note to the buyer ("the late date is your call").
- Buyer decisions: accept, handle, hand back, receive and undo (receipts can be undone, and what they taught is forgotten).
- All 6 Rovo/MCP actions run correctly through the dev trigger: late lines, PO status (by key, number or last digits), supplier record, arriving, log supplier update (phone note → read-back email), and ask supplier now.
- Panel, queue and actions recompute risk as of today when they read a PO.
- `forge lint` is clean. Deployed to development; the version number moves with each deploy.

**Next**
1. A local UI render and screenshot script (the browser is not signed in): render delivery, queue and admin with real resolver output.
2. A UI/UX pass on the three screens.
3. CSV import ("Update from open-PO report") on the admin page.
4. Hard testing: a fresh install path, and a held-out eval rerun.
5. Submission kit: README, judge install steps (including enabling MCP tools), Devpost text, a 3-minute demo script, an architecture diagram, and a production manifest with no web triggers.

**Waiting on humans (BLOCKERS.md):** inbox check of the emails suppliers get; Rovo chat and MCP proof in `forge logs` (needs a signed-in user); video; enabling MCP tools in admin.

**Dev tools:** `scripts/dev.sh '<json>' [jq]` drives the dev-run trigger as the admin (setup, runAgent, reply, customerComment, selfTestPO, decide, panel, queue, action, resetSample). `scripts/site.sh` is the REST helper. Both redact the site host and email.

**Buddy watch:** LVG was running on vik at 05:10 UTC (resumed by the coordinator at 05:06). Next check at about 05:55.

_Updated 2026-12-21 05:28 UTC._
