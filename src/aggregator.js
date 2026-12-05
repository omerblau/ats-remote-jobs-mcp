import {
  fetchGreenhouse,
  fetchLever,
  fetchAshby,
  fetchRemoteOK,
  fetchRemotive,
  fetchArbeitnow,
  fetchHimalayas,
} from "./providers.js";

const DEFAULT_SOURCES = [
  "greenhouse",
  "lever",
  "ashby",
  "remoteok",
  "remotive",
  "arbeitnow",
  "himalayas",
];

const DEFAULT_SLUGS = [
  "stripe",
  "linear",
  "palantir",
  "airbnb",
  "cloudflare",
  "figma",
  "coinbase",
  "discord",
  "anthropic",
  "openai",
  "vercel",
  "supabase",
  "notion",
  "datadog",
  "gitlab",
  "zapier",
  "deel",
  "ramp",
  "plaid",
  "brex",
  "scaleai",
  "retool",
  "posthog",
  "planetscale",
  "tailscale",
  "modal",
  "elevenlabs",
  "cursor",
  "mercury",
  "rippling",
];

export function deduplicateJobs(jobs) {
  const seen = new Set();
  const out = [];
  for (const job of jobs) {
    if (!job || !job.title) continue;
    const urlKey = job.applyUrl ? job.applyUrl.split("?")[0].toLowerCase() : "";
    const fallbackKey = `${(job.company || "").toLowerCase()}::${job.title.toLowerCase()}`;
    const key = urlKey || fallbackKey;
    if (seen.has(key) || seen.has(fallbackKey)) continue;
    seen.add(key);
    seen.add(fallbackKey);
    out.push(job);
  }
  return out;
}

export function filterAndSortJobs(jobs, opts = {}) {
  const keywords = (Array.isArray(opts.keywords) ? opts.keywords : [])
    .map((k) => String(k).trim().toLowerCase())
    .filter(Boolean);
  const remoteOnly = Boolean(opts.remoteOnly);
  const locationFilter = (opts.locationFilter || "").trim().toLowerCase();
  const seniorityFilter = (Array.isArray(opts.seniority) ? opts.seniority : [])
    .map((s) => String(s).trim().toLowerCase())
    .filter(Boolean);
  const postedWithinHours = Number(opts.postedWithinHours) || 0;
  const maxAgeDays = Number.isFinite(opts.maxAgeDays) ? opts.maxAgeDays : 30;
  const maxResults = Math.max(1, Math.min(Number(opts.maxResults) || 100, 5000));
  const nowMs = opts.nowMs || Date.now();
  const cutoffMs =
    postedWithinHours > 0
      ? nowMs - postedWithinHours * 3600 * 1000
      : maxAgeDays > 0
        ? nowMs - maxAgeDays * 86400 * 1000
        : 0;

  const filtered = jobs.filter((job) => {
    if (remoteOnly && !job.isRemote) return false;
    if (locationFilter && !(job.location || "").toLowerCase().includes(locationFilter)) {
      return false;
    }
    if (seniorityFilter.length > 0 && !seniorityFilter.includes((job.seniority || "mid").toLowerCase())) {
      return false;
    }
    if (cutoffMs > 0 && job.postedAt) {
      const t = new Date(job.postedAt).getTime();
      if (!Number.isNaN(t) && t < cutoffMs) return false;
    }
    if (keywords.length > 0) {
      const hay = `${job.title} ${job.company} ${job.department} ${(job.tags || []).join(" ")}`.toLowerCase();
      if (!keywords.some((kw) => hay.includes(kw))) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0;
    const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0;
    return tb - ta;
  });

  return filtered.slice(0, maxResults);
}

async function mapWithConcurrency(items, limit, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = items[idx++];
      const res = await fn(cur);
      if (Array.isArray(res)) results.push(...res);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function aggregateJobs(input = {}) {
  const sources = new Set(
    Array.isArray(input.sources) && input.sources.length > 0
      ? input.sources.map((s) => String(s).toLowerCase())
      : DEFAULT_SOURCES
  );
  const slugs =
    Array.isArray(input.companySlugs) && input.companySlugs.length > 0
      ? input.companySlugs.map((s) => String(s).trim()).filter(Boolean)
      : DEFAULT_SLUGS;
  const includeDescription = Boolean(input.includeDescription);

  const tasks = [];
  if (sources.has("remoteok")) tasks.push(fetchRemoteOK(includeDescription));
  if (sources.has("remotive")) tasks.push(fetchRemotive(includeDescription));
  if (sources.has("arbeitnow")) tasks.push(fetchArbeitnow(includeDescription));
  if (sources.has("himalayas")) tasks.push(fetchHimalayas(includeDescription));

  if (sources.has("greenhouse")) {
    tasks.push(mapWithConcurrency(slugs, 4, (s) => fetchGreenhouse(s, includeDescription)));
  }
  if (sources.has("lever")) {
    tasks.push(mapWithConcurrency(slugs, 4, (s) => fetchLever(s, includeDescription)));
  }
  if (sources.has("ashby")) {
    tasks.push(mapWithConcurrency(slugs, 4, (s) => fetchAshby(s, includeDescription)));
  }

  const batches = await Promise.all(tasks);
  const rawJobs = batches.flat();
  const deduped = deduplicateJobs(rawJobs);
  const finalJobs = filterAndSortJobs(deduped, input);

  const bySource = {};
  for (const j of finalJobs) {
    bySource[j.source] = (bySource[j.source] || 0) + 1;
  }

  return {
    totalRaw: rawJobs.length,
    totalDeduped: deduped.length,
    returned: finalJobs.length,
    bySource,
    jobs: finalJobs,
  };
}
