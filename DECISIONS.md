# Decisions log: supplier-deliveries

Each entry: date, decision, reason. Newest at the bottom.

## 2026-12-21
1. **Working product name: "Arrivals".** Plain, describes the outcome (parts arriving), no name collision found on the Atlassian Marketplace or in the Codegeist entry list. Can still change at branding time.
2. **Projects on the shared demo site: SDL is reserved for the real install, SDL2 is a scratch project.** SDL2 ("SDL2 scratch (supplier-deliveries)", company-managed general service project, service desk id 21) exists for platform experiments only. SDL will be created by the app's own setup flow, so the judges' first-run path gets tested on our own site exactly as they will run it.
3. **Site helper redacts the host and email.** `scripts/site.sh` reads credentials from the context-pack `.env` at call time and strips the site host and Forge email from all output, because the shared brief treats them as secrets.
4. **One Forge app, registered in the existing "codegeist" developer space** (app id `466b780c-f181-4d16-aac3-b908ce477dc6`, development environment, v2.0.0 deployed, not yet installed). Runtime nodejs24.x, UI Kit (native render) so screens look like Jira.
5. **Platform facts from the sibling supplier-quality thread (to re-verify for our own app, not assumed):** the `avi:jira:commented:issue` trigger payload carries the comment author's `accountType` and `jsdPublic`; Forge LLM (`claude-haiku-5-5`) answered from a trigger in about 1.1 s with no billing setup; real customer-authored email replies can be produced with an Azure Communication Services sender (Azure-managed domain) mailing only the project's own JSM address. We do not share their project or resources.
