# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 1 (research: user, data, market) running alongside platform checks. Paused for an account move on 2026-12-21.

**What works**
- Forge CLI 16.2.0 logged in. App "Arrivals - supplier deliveries" registered (id `466b780c-f181-4d16-aac3-b908ce477dc6`), lint clean, v2.0.0 deployed to development. **Not installed on the demo site yet.**
- The stub app (`app/`) has: a comment trigger that logs the payload shape, an LLM probe web trigger (`claude-haiku-5-5`), a Rovo agent + action + `rovo:mcp` stub, and a `jira:issueContext` panel stub.
- Scratch JSM project **SDL2** exists (service desk 21, queues 334-336, request types 374-376). **SDL** is not created yet (reserved for the real install).
- Data samples on disk (`research/samples/`): BPI Challenge 2019 (first rows, CSV + XES part) and USAID SCMS delivery history (10,324 shipment lines with scheduled vs delivered dates; licence still to verify).
- Forge docs saved in `research/docs/` (modules, scopes, JSM + Jira OpenAPI specs).

**Exact resume point (next steps, in order)**
1. Relaunch the two research delegates from `research/briefs/` (user's day → `research/user-research.md`; market and competition → `research/market.md`). They were cancelled minutes after starting because of the account move.
2. Data (myself): verify licences (BPI 2019 on 4TU = CC BY 4.0; USAID SCMS licence on data.gov/USAID DDL), then compute per-vendor promise-vs-actual and order-to-receipt lead-time stats. The full BPI XES is 728 MB: stream it or run it on burst, not on the Mac.
3. Platform checks (myself): `forge install` on the demo site (Jira), then verify live: Forge LLM via the web trigger, comment-trigger payload for customer vs agent comments, whether an app's public comment emails the JSM customer, whether a Forge Rovo agent can be a work-item assignee, and the SDL2 email channel address.
4. Write USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md; then build.
5. Also read `apps/WATCH.md` (coordinator asked this thread to look after one buddy thread).

**Blockers:** none.

_Updated 2026-12-21 (account move)._
