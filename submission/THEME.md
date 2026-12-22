# Theme: Arrivals

Arrivals is built with Forge UI Kit, so it wears the Atlassian Design System's light theme. Every diagram, gallery image, thumbnail and
film card uses the same values. They come from the tokens the screens use (`@atlaskit/tokens`, light theme) and from the app's own chart
colours (`app/src/frontend/status.js`). The machine-readable copy is [`tools/theme/tokens.json`](../tools/theme/tokens.json).

## Colours

| Use | Hex | Token |
|---|---|---|
| Background | `#FFFFFF` | `elevation.surface` |
| Group in a diagram | `#F8F8F8` | `elevation.surface.sunken` |
| Text, headings | `#292A2E` | `color.text` |
| Second line | `#505258` | `color.text.subtle` |
| Small print | `#6B6E76` | `color.text.subtlest` |
| Card border | `#DDDEDD` | `color.border` (`#0B120E24`) on white |
| Lines, arrows, plain boxes | `#7D818A` | `color.border.bold` |
| Primary button, links | `#1868DB` | `color.background.brand.bold`, `color.link` |

A coloured box means the same thing as in the app:

| Meaning | Fill | Border |
|---|---|---|
| **Needs you**: the buyer's turn | `#F8EEFE` | `#AF59E1` |
| **On track** | `#EFFFD6` | `#6A9A23` |
| Arrivals at work (diagrams only) | `#E9F2FE` | `#357DE8` |
| Everyone and everything else | `#FFFFFF` | `#7D818A` |

Charts and the delivery timeline: Late `#C9372C`, At risk `#CF9F02`, On track and Kept `#22A06B`, No date `#8C8F97`. The timeline's shapes are
fixed too: dashed line = needed, diamond = promised, dot = expected, pale bar = likely range.

## Type and shape

- **Font:** Atlassian Sans, as in Jira. Fallbacks: the system font, Segoe UI, Helvetica Neue, Arial. Headings weight 653, body 400.
- **Corners:** 6 px. **Borders:** 1 px. **Spacing:** steps of 8 px.

## Do and don't

- **Do** use a white background, left-aligned headings, and the panel's own words for a status.
- **Don't** use navy or cream backgrounds, gradients, shadows, all-capital labels, or red for anything that isn't late or an error.
- **Don't** recolour or retouch a real screenshot. Only the frame around it follows this page.
- The props in `shoot-props/` are exempt on purpose: they show a chat, an inbox and a spreadsheet, not Arrivals.

## Film

- **Cards:** [cards/architecture.png](cards/architecture.png) and [cards/end.png](cards/end.png), 1920 × 1080. The film opens on a prop, so it has no title card.
- **Captions:** Atlassian Sans (or Inter) 600, 36 px at 1080p, `#292A2E` on a white box with a 1 px `#DDDEDD` border, 6 px corners, 12 × 20 px padding, 64 px from the left and bottom edges. Cut in and out, no animation.

## Redraw

`node tools/theme/render.mjs` rewrites the `.mmd` sources and the same diagrams in README, ARCHITECTURE and DEVPOST.
With `MODULES=<folder with puppeteer-core and mermaid>` it also draws every image from `tools/theme/frames.html`. The raw screenshots and
the font file stay outside the repo, in `.dev/`. Mermaid ignores a theme value with a hyphen, so its font list has no `sans-serif`.
