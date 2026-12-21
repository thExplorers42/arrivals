# DONE: Arrivals (supplier-deliveries)

The definition of done in SHARED-BRIEF §7 is met, as of 21 Dec 2026, 10:00 UTC. The production build that judges install, **2.11.0**, is on the demo site. It runs the golden journey, and its Rovo agent and MCP tools work, with `forge logs` lines for each. The submission kit is drafted. What is left needs a person: see "Human steps left" below.

## Definition of done, item by item

| Item | Evidence |
|---|---|
| A fresh install on the demo site runs the golden journey without errors | `proof/golden-journey.txt` §1. Production was installed fresh at 07:42 UTC and set up from the admin page. The first run found a project-name clash, which was fixed in the next build; the second run finished setup in about 50 s. The journey then ran through the real panel; `forge logs` shows the reply read in 3.3 s. §2–3b repeat it on the restarted sample (SDL-74, 09:02), then run the second half: expedite, the supplier's good news, hand back. The last step was re-checked on 2.11.0 at 09:47 ("All 2 open lines expected before they're needed"). |
| `forge lint` clean | "No issues found" for the development manifest and for the production manifest (`scripts/prod-manifest.sh`, swapped in and linted), at about 09:50 UTC. Every production deploy (2.8.0 to 2.11.0) also linted clean. |
| Every bonus target works, with proof in forge logs | **Best Agents:** `proof/rovo-agent.txt`. On production at 08:13 UTC, Rovo chat answered "Will the tins for filling run FR-2201 make it?", logged as `called late-lines via Rovo agent`. The write action with Rovo's "Please review" card ran on the development build. **Best MCP:** `proof/mcp.txt`. On production at 08:14, an outside client (OAuth 2.1) listed 6 tools and called the read tools. At 09:10–09:13 it called both write tools, logged as `called … via MCP or another client`. `proof/golden-journey.txt` §3b adds the MCP calls at 09:38 and 09:47. |
| UI pass complete | Panel, list and setup page in Jira, UI Kit with Atlassian Design System components. They were fixed for Jira's 320 px right column (DECISIONS.md 30–33). Five production screenshots are in `submission/screens/`. |
| Submission kit drafted | See the next section. |

## The submission kit

- **README.md:** user-flow diagram at the top and architecture diagram in "How it works" (Mermaid). Also the screens, the measured results, the proof links, and runnable setup from source.
- **`submission/JUDGE-INSTALL.md`:** install, the sample, the journey step by step, Rovo, MCP (with the admin switch and the endpoint), real email, own project, the optional SLA, start again or clean up, troubleshooting.
- **`submission/DEVPOST.md`:** every field (*(human)* where a person fills it). It covers features, the technology requirement, both bonus write-ups, challenges, and what's next. It also gives the gallery order and captions, and the diagrams to insert as PNGs.
- **`submission/DEMO-SCRIPT.md`:** a 2:45 story-first film, with beats and shots, a recording runbook, disclosures and sources. If outgoing mail stays off, the film uses the phone path.
- **`submission/ARCHITECTURE.md`**, plus **`submission/diagrams/`**: the Mermaid sources and their PNG and SVG exports (user flow, architecture, the reply sequence).
- **`submission/skills/arrivals-delivery-status/SKILL.md`:** an open skill (MIT) for third-party MCP agents.

## Commands run and results (21 Dec 2026, UTC)

| When | Command | Result |
|---|---|---|
| 07:40 onward | `scripts/prod-manifest.sh --deploy` (each production build up to 2.11.0) | Each deploy: lint "No issues found", development manifest restored |
| 09:46–09:47 | `node apps/tools/mcp-client/client.mjs <endpoint> call po-status / log-supplier-update` (hero PO) | "good news, coil came in early, all 4000 tins and the lids ship tomorrow" → both lines "ships Tue 22 Dec", expected Mon 28 Dec, on track; `read reply … "ms":3740 … "statements":2` |
| 09:45–09:56 | `forge logs -e production --since 1h` | The last hour's MCP calls, each with its caller (quoted in `proof/`; the 08:13 Rovo and 08:14 MCP lines were pulled earlier) |
| 09:45–09:56 | `cd app && npm test` | 28 of 28 pass |
| 09:45–09:56 | `forge lint` (development and production manifests) | "No issues found" |
| 09:45–09:56 | `npx -y @mermaid-js/mermaid-cli` on README, ARCHITECTURE and DEVPOST | All 7 diagrams render. This caught a ";" that broke the sequence diagram on GitHub; now fixed. |
| 09:45–09:56 | `forge eligibility -e production` | "The version of your app [2.11.0] that's deployed to [production] is eligible for the Runs on Atlassian program." |

Earlier measurements, with their own files:
- `eval/RESULTS.md`: Sonnet 5.5 read 72 of 72 replies correctly, with 0 harmful errors. Haiku 5.5 got 46 of 72.
- `DATA.md`: the BPI 2019 facts.
- `proof/golden-journey.txt` §4: statuses and the SLA for each kind of message.

## State of the demo site

- **Production 2.11.0** is installed. The development install was removed.
- The MCP switch is **on** for the production install. A reinstall turns it off, so don't reinstall.
- The sample project **SDL** has been used for tests:
  - SDL-74, the hero PO, went through the whole journey and is now on track.
  - SDL-81 and SDL-84 have extra updates.
  - **Before filming, run Jira settings › Apps › Arrivals setup › Start the sample again**, so the dates are relative to the recording day.
- Only our keys were used: SDL, and SDL2 for scratch.

## Human steps left (exact steps in BLOCKERS.md)

1. **Outgoing mail (site owner or coordinator).** It is off site-wide on the demo site: a provisioning bot turned it off on 17 Dec. Decide whether to turn it on. It is needed for steps 2 and 3, but not for judging.
2. **Mailbox check** (needs step 1). What a supplier receives, the sender name, and a reply landing on the request.
3. **Record the film** (`submission/DEMO-SCRIPT.md`). Start the sample again first. With mail off, use the phone path the runbook describes.
4. **Share the install link** for the production environment (developer console › Arrivals › Distribution). BLOCKERS.md lists what the app stores, for the form.
5. **Fill in Devpost** from `submission/DEVPOST.md`: video link, install link, repository if published, gallery images. Review the "AI assistance" paragraph.
6. Optional: a Marketplace listing.

## Limits we know about (also stated in the docs)

- One buyer per installation.
- JSM shows the Arrivals queue page in every service project, because queue pages can't take display conditions. In other projects, it says where Arrivals runs, with a link.
- Real email can't leave this demo site while outgoing mail is off. The reply path was proven with phone updates through the panel, Rovo and MCP, which run the same pipeline as an emailed reply. A real emailed reply was not proven on this site.
- The project-name-clash fix has not run live: we may not create projects outside our keys. The error it handles is the one logged at 07:48.
- Actions read Jira as the person asking (`asUser`). We did not test them with a restricted user.
