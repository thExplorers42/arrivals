# BLOCKERS and human-only steps

Human steps are collected here; each has exact instructions. Nothing below blocks the build: the app, the proof and the submission kit are done without them.

## 1. Outgoing mail is off on the demo site (site admin, before the mailbox check and the film)
JSM sends no email from this site: SDL › Space settings › Notifications › Customer notifications says "We can't send customer notifications because Outgoing Mail is turned off". All ten customer notifications in SDL are already on. The switch is site-wide, so a thread must not flip it (other teams' projects on the shared site would start emailing their customers).
- **Who:** the person who owns the shared demo site (coordinator to decide).
- **How:** Jira settings (gear) › System › Outgoing mail › enable. Check first that no other project on the site has customers at real outside addresses.
- **Needed for:** step 2 below and the film's beats 5 and 8 (the supplier's email and Tom's emailed reply). Without it, the film can show the supplier side with "Add supplier update" (phone call), which is already proven in production.

## 2. To verify (human, needs the site owner's mailbox and step 1)
1. **What suppliers actually receive.** One sample supplier contact can use a plus-addressed variant of the site owner's email (admin page › set up with "send sample emails to my inbox"). After **Ask now** on that supplier's PO, check that inbox for:
   (a) whether JSM sends anything before the Arrivals email (Arrivals makes the contact the reporter with notifications off, so the first email should be the ask),
   (b) the Arrivals follow-up, signed by the buyer with the "Sent by Arrivals for …" footer,
   (c) the sender name JSM shows,
   (d) that replying to (b) appears on the request within a minute, and that the Arrivals panel reads it.
   Note anything odd in STATUS.md.
2. **Optional: Ask now refused for someone outside the team.** Needs a second account that is neither the buyer nor an agent in the Arrivals project; our demo site has one account. Call `ask-supplier-now` over MCP as that account, or press **Ask now** on a PO. Expected: `Only the buyer or someone on the <KEY> service team can write to a supplier. Ask <buyer> instead.`, nothing on the request, and `forge logs` showing `action ask-supplier-now {"refused":"not the buyer or on the service team",…}`. Unit tests already run this path on the real code (`app/test/guards.test.mjs`).

## 3. For the submission (human)
- Record the video (`submission/DEMO-SCRIPT.md`, recording runbook). Start with admin page › **Start the sample again** so the dates are relative to the recording day.
- Share the install link (developer console › Arrivals › Distribution) for the **production** environment (2.13.0 is deployed and eligible for Runs on Atlassian). If the form asks what the app stores:
  - Atlassian account ids and display names: the buyer, and the supplier contacts (JSM customers).
  - The admin's own email address, only if they switch on "Send the sample supplier emails to my inbox".
  - Suppliers' words quoted from request comments.
  - Everything is kept in Forge storage and in the `arrivals` issue property on each PO request. Nothing leaves Atlassian; replies are read by Forge LLM.
- Fill in Devpost from `submission/DEVPOST.md`: the gallery order and captions are at the top. Review the "AI assistance" paragraph; it is marked *(human)*.
- Judges must switch on MCP tools for the app themselves: admin.atlassian.com › Apps › Sites › (site) › Connected apps › Arrivals - supplier deliveries › **Details** tab › **Tools** › "Expose tools to MCP-compatible apps" › Enable tools. This step is in `submission/JUDGE-INSTALL.md`. On our demo site it is on for the production install; a reinstall turns it off again (deploying a new version doesn't).
- **Forge LLM billing (owner of the developer account).** Forge LLM has no free allowance: each reading of a supplier reply (about 1 cent) is billed to the developer account that owns Arrivals. While the app isn't a paid Marketplace app, usage is capped at $1.00 an hour across every installation. Calls work today. Before judging, check the developer console's billing for that account, and add a payment method if it asks for one. Expected spend during judging: cents to a few dollars. Don't run evals or load tests during judging: they share the same hourly quota.
- Optional: Marketplace listing submission (the Devpost text can serve as the listing copy).

## Resolved
- 2026-12-21 06:50 UTC: the shared Safari window showed "Let's confirm you are human" on every demo-site page. A person cleared it; all later browser runs (production setup, panel, queue, Rovo) worked.
- 2026-12-21 08:00 UTC: the production reinstall turned the MCP switch off; the coordinator turned it on again. Production MCP calls work (proof/mcp.txt).
