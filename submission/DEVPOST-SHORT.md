# Arrivals
Your supplier said Tuesday. Should you believe it?

## The problem

Factory buyers email suppliers all day asking when orders will arrive. The dates keep slipping, and a late part can hold up a whole job.

## What it does

- Your own AI assistant can ask Arrivals whether to believe a supplier's date, ask the supplier for a new one, and record the answer. It uses MCP, a standard way for AI apps to use tools.

![Claude asks Arrivals about a Tuesday promise and says to plan for Monday 4 January](devpost/gallery-6-mcp.png)

- Arrivals reads a supplier's reply and tells the buyer when the order will miss the date it is needed.

![An order needed Mon 4 Jan but expected Fri 8 Jan, with the supplier's words and three choices](devpost/gallery-1-hand-off.png)

- It checks each promise against how late that supplier usually is, and shows its reasoning.

![The panel explains that this supplier's promises usually run 3 days late, so expect Fri 8 Jan](devpost/gallery-2-why.png)

- One list shows which orders need a person, and why. Copy dates puts the new dates back in your spreadsheet.

![The Needs you list with the orders that need a person, each with a reason, a needed date and an expected date](devpost/gallery-3-list.png)

- Anyone planning work can ask Rovo, Atlassian's AI assistant, if their parts will come on time.

![Rovo says the tins for a filling run are late, then shows a review card before it records a phone call](devpost/gallery-4-rovo.png)

- You can try it with a sample paint factory that takes about a minute to set up.

![The setup page, with a chart of the promises each supplier kept](devpost/gallery-5-setup.png)

## How it's built

Arrivals is one app on Forge (Atlassian's app platform), inside Jira Service Management. AI reads the replies; ordinary code checks its quotes, works out the dates and writes the emails.

![How suppliers, buyers, Jira, Rovo and the Arrivals app connect](devpost/diagram-architecture.png)

## Try it

- [Install Arrivals](https://developer.atlassian.com/console/install/466b780c-f181-4d16-aac3-b908ce477dc6?signature=AYABeA7j%2BFFA%2FaI9BByI1DL5kKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMHn%2BfV%2BHZwpchyb6BK5G2r%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6ehSi5jA%2B4He0QfmIi3aacCKKOOxZ53rqUS67UbGhSEJot8BTzH9AsapmCmskTQY8FYY4K0WZwifVbRzPsH3VAuY%3D&product=jira)
- [Code on GitHub](https://github.com/thexplorers42/arrivals)
- To let your AI assistant use it, go to admin.atlassian.com → Apps → Sites → your site → Connected apps → Arrivals - supplier deliveries → View app details → Expose tools to MCP-compatible apps → Enable.
- [Step-by-step guide for judges](https://github.com/thexplorers42/arrivals/blob/main/submission/JUDGE-INSTALL.md)

## Category and bonus

Category: Apps for Business Teams.

**Bonus: Best app with Atlassian MCP.** A buyer's own AI asks "can I believe Tuesday?", then asks the supplier. We ran it on the live app with Claude Code. It answered "plan for Monday 4 January", asked the supplier for a missing date, and Jira logged who asked. Seven tools, an open skill file for other AI agents, and [the whole conversation](https://github.com/thexplorers42/arrivals/blob/main/submission/proof/mcp-agent-transcript.md) are in the repo.
