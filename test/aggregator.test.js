import test from "node:test";
import assert from "node:assert/strict";
import { deduplicateJobs, filterAndSortJobs, aggregateJobs } from "../src/aggregator.js";
import { stripHtml, inferRemote } from "../src/providers.js";

test("stripHtml and inferRemote normalize cleanly", () => {
  assert.equal(stripHtml("<p>Hello &amp; <b>World</b></p>"), "Hello & World");
  assert.equal(inferRemote("Remote - US", "Software Engineer", []), true);
  assert.equal(inferRemote("San Francisco, CA", "Staff Engineer", ["onsite"]), false);
});

test("deduplicateJobs removes duplicate URLs and company+title pairs", () => {
  const jobs = [
    { company: "Acme", title: "Backend Engineer", applyUrl: "https://acme.com/jobs/1?ref=a" },
    { company: "Acme", title: "Backend Engineer", applyUrl: "https://acme.com/jobs/1?ref=b" },
    { company: "Acme", title: "Backend Engineer", applyUrl: "" },
    { company: "Acme", title: "Frontend Engineer", applyUrl: "https://acme.com/jobs/2" },
  ];
  const out = deduplicateJobs(jobs);
  assert.equal(out.length, 2);
});

test("filterAndSortJobs applies keywords, remoteOnly, age, and newest-first sort", () => {
  const now = Date.parse("2026-11-29T00:00:00Z");
  const jobs = [
    {
      company: "A",
      title: "Senior AI Engineer",
      location: "Remote",
      isRemote: true,
      postedAt: "2026-11-25T00:00:00Z",
      tags: ["ai"],
    },
    {
      company: "B",
      title: "Office Manager",
      location: "NYC",
      isRemote: false,
      postedAt: "2026-11-28T00:00:00Z",
      tags: [],
    },
    {
      company: "C",
      title: "AI Researcher",
      location: "Remote",
      isRemote: true,
      postedAt: "2026-09-01T00:00:00Z", // too old
      tags: ["ml"],
    },
  ];
  const out = filterAndSortJobs(jobs, {
    keywords: ["ai"],
    remoteOnly: true,
    maxAgeDays: 30,
    maxResults: 10,
    nowMs: now,
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].company, "A");
});

test("live smoke test queries real public ATS & remote APIs", async () => {
  const res = await aggregateJobs({
    sources: ["greenhouse", "lever", "ashby", "remoteok", "remotive"],
    companySlugs: ["stripe", "linear", "palantir"],
    keywords: ["engineer"],
    maxResults: 15,
  });
  assert.ok(res.returned > 0, "Expected at least 1 live normalized job");
  const first = res.jobs[0];
  assert.ok(first.id && first.source && first.title && first.applyUrl);
});
