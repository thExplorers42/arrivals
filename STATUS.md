# STATUS: supplier-deliveries ("Arrivals")

**Phase:** 5 (build). Phases 1–4 are done: USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md.

**What works**
- Research: `research/user-research.md` (15 job ads, about 60 practitioner sources) and `research/market.md` (competitors, Marketplace, Codegeist overlap).
- Real data: BPI 2019 processed on burst (120,128 goods PO lines, per-vendor lead-time stats in `data/bpi2019/`). SCMS evaluated and rejected.
- Forge app registered, deployed and **installed on the demo site (Jira)**. Forge LLM verified from our app: `claude-haiku-5-5`, 1.1 s, correct date (2027-01-08 from "8th Jan").
- Fixed: `"type": "module"` in package.json broke `@forge/resolver` (all functions failed to load).

**Next:** build the engine (extraction + rules + expected-date model) with an eval set, then setup and sample data on project SDL, the comment trigger, the agent loop, the Delivery panel, the queue page, Rovo + MCP, and CSV import.

**Blockers:** none. Human steps in BLOCKERS.md.

**Buddy watch:** LVG (vik) is parked until 05:05 UTC; check after that.

_Updated 2026-12-21 00:20 UTC._
