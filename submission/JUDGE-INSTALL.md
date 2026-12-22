# Arrivals: install and try it (about 15 minutes)

Arrivals follows up open purchase orders with suppliers in Jira Service Management. This guide sets up a sample paint plant on your site, walks the main journey through the real screens, then tries the Rovo agent and the MCP tools.

## What you need

- A Jira Cloud site with **Jira Service Management**, where you are a site admin. Setup creates one service project and puts you on its service team.
- **Rovo** on the site, for step 5.
- For step 6: an MCP client, such as Claude, Cursor, VS Code or the MCP Inspector (`npx @modelcontextprotocol/inspector`).

## 1. Install (1 minute)

Open the install link, [Install Arrivals (production)](https://developer.atlassian.com/console/install/466b780c-f181-4d16-aac3-b908ce477dc6?signature=AYABeA7j%2BFFA%2FaI9BByI1DL5kKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMHn%2BfV%2BHZwpchyb6BK5G2r%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6ehSi5jA%2B4He0QfmIi3aacCKKOOxZ53rqUS67UbGhSEJot8BTzH9AsapmCmskTQY8FYY4K0WZwifVbRzPsH3VAuY%3D&product=jira), choose your site and approve. Arrivals asks to read and write Jira work and service requests (it comments, assigns and moves PO requests), to manage service-desk customers (suppliers' contacts) and Jira configuration (setup creates the project and its request type), and to use app storage. "Allow impersonation" lets it write to suppliers **as the buyer**, with a line saying Arrivals sent it.

## 2. Set up the sample (about 1 minute)

1. **Jira settings** (gear, top right) › **Apps**, then **Arrivals setup** in the left menu.
2. Under **Explore with example orders**, keep the key **ARR** (or type another unused key).
3. Optional: switch on **Send supplier emails to my inbox**. Only needed for step 7.
4. Click **Create example project**. A progress bar runs for about a minute.

You get a service project **Supplier deliveries** with:
- the request type **Delivery follow-up**;
- six suppliers, each a JSM organization with its contact as a customer;
- 14 open purchase orders at different stages;
- each supplier's **real order-to-receipt history**, from the BPI Challenge 2019 purchasing log of a paint and coatings company.

The page then says **Running**. All dates are relative to today, so yours will differ from the screenshots.

## 3. The list (1 minute)

Open the **Supplier deliveries** project. In its sidebar under **Queues**, click **Arrivals**.
- A four-step tour opens the first time. **Skip** it or step through; **Take the tour** replays it.
- The counts at the top filter the table. On the timeline, a dot right of the dashed line arrives late.
- **Needs you** lists the POs where a person has to decide, each with one sentence saying why. On new example orders that is 3 POs.
- **Late**, **At risk**, **On track** and **All open** list the open lines with three dates each: **Needed** (at your dock), **Promised** (the supplier's own words) and **Expected** (the promise moved by that supplier's record).

**Copy dates**, above the table, gives every open line as a table to paste into Excel: needed, promised, expected and the supplier's words.

## 4. The main journey (5 minutes)

**The reply.** Click PO **4500018342 · Hollis Can Co.** (the "tins for filling run FR-2201") in **All open**. In the right column, open the **Arrivals** panel. It says Arrivals is waiting for Tom Reyes's reply, and when it will remind him.

Tom phones you. Click **Add supplier update**, choose **Phone call**, and paste his words:

> we can ship 2000 tins thu, rest the week after – waiting on coil

Click **Add**. Within a few seconds:
- **Line 10** splits in two, each half with Tom's words quoted. Forge LLM reads the reply, and code keeps a date only if its quote appears word for word.
- **Expected** for the second half lands after the need date. Hollis has kept 3 of their last 9 promises, and the panel says how it got the date ("at the median their promises run 3 days late … so expect …").
- The request's activity has three new comments:
  - your phone note (internal);
  - a public reply to Tom, as you, confirming what was noted and asking about line 20 (the lids he didn't mention);
  - an internal **Needs you** note quoting "rest the week after".
- The PO is assigned to you, so it is also in JSM's **Assigned to me** queue. The request status is **Waiting for customer**: the supplier has the ball.

**Your decision.** The panel offers **Ask to expedite**, **Accept the new date** and **I'll handle it**.
1. Click **Ask to expedite**. A draft opens; edit it and **Send**. It goes to Tom in the request thread, from you, and Arrivals leaves the PO to you.
2. Tom answers. Click **Add supplier update** again and paste:
   > good news, coil came in early, all 4000 tins and the lids ship tomorrow
3. Both lines now ship tomorrow, so both are expected before the need date and the panel shows **On track**. While the PO is yours, Arrivals only records and writes nothing to Tom. Click **Hand back to Arrivals**: it carries on and checks again before the date.

Every recorded statement in the panel's activity has **Undo**.

**Taking over by writing yourself.** On any other PO, write a public reply to the supplier in the request (**Reply to customer**). Arrivals notices within seconds, steps back and assigns the PO to you; the panel then says you're handling it. **Hand back to Arrivals** resumes.

## 5. The Rovo agent (2 minutes)

Top bar › **Ask Rovo** › open the agent list › choose **Arrivals**. Try the conversation starters, or ask:
- *Will the tins for filling run FR-2201 make it?* It calls **late-lines** and answers with each line's dates and Tom's words.
- *How reliable is Hollis Can Co.?* It answers from the supplier record (**supplier-record**).
- *Hollis just called: the rest of PO 4500018342 ships Monday.* This is a write action (**log-supplier-update**). Rovo shows its own **Please review** card first; after **Confirm**, the update runs through the same reading as a supplier email, and the PO's panel shows it.

## 6. The MCP tools (3 minutes)

Arrivals exposes the same seven actions as MCP tools for other AI clients.

1. **Switch the tools on.** They are off by default for each installation. In admin.atlassian.com go to **Apps › Sites › (your site) › Connected apps › Arrivals - supplier deliveries**. On the **Details** tab, scroll to **Tools**: "Expose tools to MCP-compatible apps" › **Enable tools** › confirm. Reinstalling the app turns this off again.
2. **Connect a client** to this remote MCP server:
   ```
   https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6
   ```
   - Claude Code: `claude mcp add --transport http arrivals https://mcp.atlassian.com/forge/466b780c-f181-4d16-aac3-b908ce477dc6`
   - MCP Inspector: Transport **Streamable HTTP**, the URL above, **Connect**.
   
   Atlassian's consent page opens: pick your site and **Accept**. Your site is listed only once step 1 is done.
3. **Try it.** `tools/list` shows seven tools: `check-promise`, `late-lines`, `po-status`, `supplier-record`, `arriving`, `log-supplier-update` and `ask-supplier-now`. Ask your assistant these three, in order:
   - *Iris Colour says the blue paste on PO 4500018371 will arrive next Tuesday. Should I believe it?*
   - *Ask them for a date on the red paste now.*
   - *Pilar just called: the red ships Monday. Put it on record.*

   The first records nothing. The second adds a public question to the PO's request, from you. The third updates the dates, and the PO's **Arrivals** panel shows them. [Here is the same conversation](proof/mcp-agent-transcript.md) on our site. For Claude Code, copy [skills/arrivals](../skills/arrivals/SKILL.md) into `.claude/skills/` first, so it knows the workflow.

   Tools run with your own Jira permissions. Updates logged this way are labelled "added by <you> via an AI assistant" on the request. `ask-supplier-now` works only for the buyer or someone on the project's service team; it writes from you, and the PO's log names you.

## 7. A real supplier email (optional, needs outgoing mail)

JSM sends the emails, so the site's outgoing mail must be on: **Jira settings › System › Outgoing mail**. Some new developer sites start with it off.

If you chose **Send supplier emails to my inbox** in step 2, the sample contacts are plus-addresses of your email (for example `you+arrivals-hollis@…`).
1. On a PO that is waiting for a reply, open the panel and click **Ask now**. The email reaches your inbox, signed with your name and the line "Sent by Arrivals for …".
2. Reply **from that plus-address**. If you reply from your own address, JSM records you, the buyer, and Arrivals treats it as you taking the PO over. In Gmail, add the plus-address under **Settings › Accounts › Send mail as**.
3. Within a minute the reply appears on the request and the panel reads it, as in step 4.

## Using your own service project

On **Arrivals setup**, **Connect a service project** adds the **Delivery follow-up** request type to a project you choose, and puts you on its service team if you aren't on it yet. Nothing else changes. Then, on the **Arrivals** page, **Import orders** takes a paste from Excel or a CSV/TSV export (SAP ME2N or generic columns). It shows a preview, and nothing changes before **Import**.

## Optional: time supplier replies with a JSM SLA

New service projects come with template SLAs ("Time to first response", "Time to resolution") that don't fit orders open for weeks. In the project: **Space settings › SLAs**.
1. Delete the template SLAs.
2. Add **Supplier reply**:
   - Start: **Comment: For Customers**.
   - Pause on: **Status: Waiting for support**.
   - Stop: **Comment: By Customer** and **Resolution: Set**.
   - Goal: 16 hours on your working-hours calendar.

JSM then times every ask natively. Read-backs and "still on track?" checks come from Arrivals itself and need no answer, so they don't count against suppliers.

## Start again or clean up

- **Reset example data**, then **Reset** (on Arrivals setup) puts all 14 POs back as they were, with dates moved to today. It deletes only the requests Arrivals created for the sample.
- To remove everything: uninstall the app (Jira settings › Apps › Manage apps), then delete the **Supplier deliveries** project.

## Troubleshooting

- **"<name> isn't on the service team" on Arrivals setup.** JSM treats replies from people outside the "Service Desk Team" role as customer comments, so requests wouldn't wait for the supplier. Add the buyer in **Space settings › Access** with the role **Service Desk Team**, or run **Reset example data**, which adds them.
- **The panel doesn't show.** It shows only on PO requests created by Arrivals (sample setup or the open-PO report), not on other work items.
- **The Arrivals page in another service project** says where Arrivals runs and links there. JSM lists app pages in every service project.
- **"Arrivals' hourly limit for AI reading was reached".** Forge LLM gives each app a shared budget of about $1 of AI reading per hour, across every installation; one reading costs about a cent. If many people try Arrivals in the same hour, a reading can be refused. The panel says so and nothing is guessed. Add the update again after the next hour starts (UTC).
- **Nothing happens outside working hours.** The hourly run writes to suppliers only on working days, 8:00–17:00 in your time zone. **Ask now**, **Add supplier update** and everything in steps 4–6 work at any time.
