# Unified Tech & Remote Jobs Scraper (7 ATS & Remote APIs) — MCP Ready

Scrape live, deduplicated remote and tech job postings from **7 major ATS and remote job boards** in a single fast run — **no proxies required**.

Built for **AI agents (MCP)**, recruiters, lead-gen workflows, and job aggregators.

## Supported Sources
- **ATS Boards:** Greenhouse, Lever, Ashby
- **Remote Job APIs:** RemoteOK, Remotive, Arbeitnow, WorkingNomads

## Key Features
- **Zero Proxy Cost:** Calls official public ATS & remote board APIs directly.
- **Automatic Deduplication:** Normalizes and deduplicates cross-posted roles by company + title.
- **Keyword & Remote Filtering:** Filter by role keywords (e.g. `typescript`, `ai`, `devops`) and remote-only status.
- **Pay-Per-Event Pricing:** Pay only `$0.002` per job result returned, plus minimal Actor start.

## Example Input
```json
{
  "keywords": ["typescript", "ai"],
  "remoteOnly": true,
  "maxResults": 50
}
```

## Example Output
```json
{
  "title": "Senior TypeScript Engineer",
  "company": "Acme AI",
  "location": "Remote (Worldwide)",
  "source": "greenhouse",
  "remote": true,
  "url": "https://boards.greenhouse.io/acme/jobs/12345",
  "publishedAt": "2026-11-28T10:00:00.000Z"
}
```

## Use as an MCP Server Tool
Connect this Actor directly to Claude, Cursor, Windsurf, or any MCP client via Apify's MCP endpoint:
- **Actor ID:** `omerblau/ats-remote-jobs-mcp`
- **Apify API:** `POST https://api.apify.com/v2/acts/omerblau~ats-remote-jobs-mcp/run-sync-get-dataset-items?token=YOUR_TOKEN`
