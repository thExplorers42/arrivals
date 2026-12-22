# UI upgrade: research and design

Goal: each screen understood in one glance, looking like an established Marketplace app. Same behaviour, data and permissions: no new scopes, no egress, no `permissions.content` entries.

## What the research says (UI Kit docs, atlassian.design, December 2026)

| Component | Finding | Used here |
|---|---|---|
| Charts (Bar, StackBar, HorizontalBar, HorizontalStackBar, Donut, Pie, Line) | GA in `@forge/react` ≥ 11.2 (we have 11.17). `colorPalette` maps a category to a colour; `showBorder`, `hideMenu`, `height` tune the frame | StackBarChart: open lines by week needed. HorizontalStackBarChart: promises kept and late per supplier |
| ProgressTracker | 3–6 steps with 1–2 word labels; `current` / `visited` / `unvisited` | Follow-up stage on a PO; setup steps |
| Frame | Renders a static resource inside a UI Kit screen, one per module, sizes itself to its content, talks to the app with `@forge/bridge` events. Needs no permission if CSS and JS are external files | "Delivery timeline": our own SVG component on the PO panel and the list |
| Pressable, Box, xcss | Tokens for colour, space and radius | Count tiles that switch the tab |
| Tabs | Works in the narrow request column with short labels | Details / Supplier / Activity on the PO; Suppliers / Messages / Data in setup |
| EmptyState | Header, one sentence, at most one main action, sentence case | List and tables with nothing in them |
| Modal | Focus-trapped, dismissible | First-run tour |
| Onboarding (atlassian.design) | 3–4 steps, benefit-led headings, two-line messages, "Next", a way out at every step | Tour copy and controls |

Not used: Donut (four counts read faster as tiles), Line (nothing changes over a long time axis), a second Frame (one per module), a custom spotlight (a Frame can't point at elements outside itself).

## Design

Status colours are one set everywhere, checked for colour-blind separation: late red, at risk amber, on track green, no date grey. They always come with a word, and on the timeline position says the same thing (right of the need line = late).

### PO panel (request, about 320 px)
- **One glance:** will it be here in time, and who has it now?
- **Before:** a stack of text: headline, box, a card of date sentences per line, buttons, supplier paragraphs, log, AI footnote.
- **After:** status, headline, **timeline** (today, the need line, promised and expected per line with the likely range), **stage tracker** Ask → Reply → Date → Delivery, the handling box with one primary button. Below: tabs Details (dates, quote, why), Supplier (promise bar, usual lead time), Activity (log, undo).

### Arrivals list (service project page)
- **One glance:** how many POs need me, and which deliveries miss their date?
- **Before:** a sentence of counts, tabs, table, a definitions footnote.
- **After:** four count tiles (Needs you, Late, At risk, On track) that filter the table; **delivery timeline** of the most urgent lines, each opening its PO; stacked bars of open lines by week needed; one table, with **All open** and **Received** above it. Definitions move to the tour.

### Arrivals setup (Jira settings)
- **One glance:** is it running, and which suppliers keep their word?
- **Before:** a green banner, small print about rules, a table with a data-source column.
- **After:** running status with one action; tabs. Suppliers: chart of promises kept and late, then the table. Messages: sender, read-back, and the schedule as label/value rows. Example data: reset it to today. Before setup: two choices side by side and a tracker while it runs.

### First-run tour
- A modal of 3–4 steps with step dots, a small picture and at most two lines each, once per user per screen (list, PO panel, setup). Skip at every step. "Take the tour" replays it.
- Forge KVS key `tour:<accountId>` holds which screens were seen. The flag travels with each screen's normal load call. If storage fails, the tour stays closed.

### Copy
Short product labels. Gone from the UI: sample/demo wording, data-source notes on suppliers, model names and token counts, definitions, rule paragraphs. Kept: one quiet line that supplier replies are read by AI (Activity tab). Data provenance and licences are in the README and data docs only; the seeded requests, comments and activity read like ordinary records.
