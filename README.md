# Unified Tech & Remote Jobs Scraper (MCP + ATS API)

Aggregate, normalize, and deduplicate live tech and remote job openings from **7 official public APIs** with zero proxies and zero browser overhead:

- **ATS Company Boards:** Greenhouse, Lever, Ashby
- **Remote Job Boards:** RemoteOK, Remotive, Arbeitnow, Himalayas

## Why Use This Actor?
- **Clean JSON Schema:** Every job is normalized into `{ id, source, company, title, location, isRemote, department, employmentType, salary, postedAt, applyUrl, tags, descriptionSnippet, scrapedAt }`.
- **AI Agent / MCP Ready:** Fast 2–5 second execution, structured filtering (`keywords`, `remoteOnly`, `locationFilter`, `maxAgeDays`), and predictable Pay-Per-Event pricing.
- **Zero Flakiness:** Queries official public JSON endpoints directly—no brittle HTML selectors.

## Example Input
```json
{
  "keywords": ["engineer", "ai"],
  "companySlugs": ["stripe", "linear", "palantir", "cloudflare"],
  "remoteOnly": true,
  "maxAgeDays": 14,
  "maxResults": 100
}
```

## Pricing (Pay-Per-Event)
- `job-result`: **\$0.002** per normalized job (`\$2.00` per 1,000 jobs)
- `actor-start`: **\$0.005** per run
