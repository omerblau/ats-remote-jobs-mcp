# Unified Tech & Remote Jobs Scraper (7 ATS & Remote APIs) — MCP Ready

Scrape live, deduplicated remote and tech job postings from **7 major ATS and remote job boards** in a single fast run — **no proxies required**.

Built for **AI agents (MCP)**, technical recruiters, B2B lead-generation pipelines, and job aggregators looking for structured, fresh engineering and product roles.

## Supported Sources
- **Direct ATS Boards:** Greenhouse, Lever, Ashby (configurable via `companySlugs`)
- **Remote Job APIs:** RemoteOK, Remotive, Arbeitnow, Himalayas

## Why Use This Actor?
- **Zero Proxy Cost:** Calls official public ATS and remote job APIs directly with zero residential proxy overhead.
- **Automatic Deduplication:** Normalizes and deduplicates cross-posted roles by URL and `company + title` key.
- **Fast Filtering & Sorting:** Filter by role keywords (e.g. `typescript`, `ai`, `devops`), remote-only status, location substring, and maximum posting age (`maxAgeDays`).
- **AI-Agent & MCP Ready:** Clean, predictable JSON schema designed for Claude, Cursor, LangChain, n8n, and Apify MCP Server.

## Input Parameters
| Field | Type | Description |
|---|---|---|
| `keywords` | Array | Case-insensitive keywords to match against job title, company, or tags |
| `sources` | Array | Enabled sources (`greenhouse`, `lever`, `ashby`, `remoteok`, `remotive`, `arbeitnow`, `himalayas`) |
| `companySlugs` | Array | Company board slugs to query on Greenhouse, Lever, and Ashby |
| `remoteOnly` | Boolean | Return only remote-friendly roles |
| `locationFilter` | String | Optional location substring filter (e.g. `Europe`, `US`, `Remote`) |
| `maxAgeDays` | Integer | Maximum age of job postings in days |
| `maxResults` | Integer | Maximum number of deduplicated jobs to return |
| `includeDescription` | Boolean | Include cleaned plain-text job description |

## Output Fields
Each dataset item contains normalized fields: `title`, `company`, `location`, `source`, `remote`, `url`, `publishedAt`, and optional `description`.

## Example Input
```json
{
  "keywords": ["typescript"],
  "companySlugs": ["stripe", "cloudflare"],
  "remoteOnly": true,
  "maxResults": 10
}
```

## Example Output
```json
{
  "title": "Senior TypeScript Engineer",
  "company": "Cloudflare",
  "location": "Remote (EMEA)",
  "source": "greenhouse",
  "remote": true,
  "url": "https://boards.greenhouse.io/cloudflare/jobs/12345",
  "publishedAt": "2026-11-28T10:00:00.000Z"
}
```

## MCP Server & REST API Integration
- **Actor ID:** `omerblau/ats-remote-jobs-mcp`
- **Sync REST API:** `POST https://api.apify.com/v2/acts/omerblau~ats-remote-jobs-mcp/run-sync-get-dataset-items?token=YOUR_TOKEN`

## Pay-Per-Event Pricing
- `$0.001` Actor start + `$0.002` per `job-result` returned.

## FAQ
**Do I need Apify proxies?** No — all 7 sources are queried via public JSON APIs.
**How fast is a typical run?** Most runs finish in 3–10 seconds.
