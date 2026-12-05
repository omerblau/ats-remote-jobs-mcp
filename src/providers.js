const USER_AGENT = "ats-remote-jobs-mcp/1.0 (+https://apify.com)";

export function stripHtml(html) {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function inferRemote(location = "", title = "", tags = []) {
  const text = `${location} ${title} ${(tags || []).join(" ")}`.toLowerCase();
  return /\b(remote|anywhere|work from home|wfh|distributed)\b/.test(text);
}

export function toIsoDate(val) {
  if (!val) return null;
  if (typeof val === "number") {
    const ms = val > 1e12 ? val : val * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function fetchJsonSafe(url, timeoutMs = 12000) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function inferSeniority(title = "") {
  const t = String(title || "").toLowerCase();
  if (/\b(intern|internship|co-op)\b/.test(t)) return "intern";
  if (/\b(vp|vice president|chief|cto|ceo|cfo|head of)\b/.test(t)) return "executive";
  if (/\b(director)\b/.test(t)) return "director";
  if (/\b(manager|engineering manager|em)\b/.test(t)) return "manager";
  if (/\b(principal|distinguished|fellow|staff)\b/.test(t)) return "staff";
  if (/\b(lead|tech lead|team lead)\b/.test(t)) return "lead";
  if (/\b(senior|sr\.?|iii|iv)\b/.test(t)) return "senior";
  if (/\b(junior|jr\.?|entry|associate|grad|new grad)\b/.test(t)) return "junior";
  return "mid";
}

function makeJob({
  id,
  source,
  company,
  title,
  location = "",
  isRemote = false,
  department = "",
  employmentType = "",
  salary = null,
  postedAt = null,
  applyUrl = "",
  tags = [],
  description = "",
  includeDescription = false,
}) {
  const cleanDesc = includeDescription ? stripHtml(description).slice(0, 600) : "";
  return {
    id: String(id),
    source,
    company: (company || "").trim(),
    title: (title || "").trim(),
    seniority: inferSeniority(title),
    location: (location || "").trim(),
    isRemote: Boolean(isRemote),
    department: (department || "").trim(),
    employmentType: (employmentType || "").trim(),
    salary: salary || null,
    postedAt: toIsoDate(postedAt),
    applyUrl: (applyUrl || "").trim(),
    tags: Array.isArray(tags) ? tags.filter(Boolean).map(String) : [],
    descriptionSnippet: cleanDesc,
    scrapedAt: new Date().toISOString(),
  };
}

export async function fetchGreenhouse(slug, includeDescription = false) {
  const data = await fetchJsonSafe(
    `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=${includeDescription ? "true" : "false"}`
  );
  if (!data || !Array.isArray(data.jobs)) return [];
  return data.jobs.map((j) => {
    const loc = j.location?.name || "";
    const dept = j.departments?.[0]?.name || "";
    return makeJob({
      id: `gh-${slug}-${j.id}`,
      source: "greenhouse",
      company: slug,
      title: j.title,
      location: loc,
      isRemote: inferRemote(loc, j.title),
      department: dept,
      postedAt: j.updated_at || j.first_published,
      applyUrl: j.absolute_url,
      description: j.content || "",
      includeDescription,
    });
  });
}

export async function fetchLever(slug, includeDescription = false) {
  const data = await fetchJsonSafe(
    `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`
  );
  if (!Array.isArray(data)) return [];
  return data.map((j) => {
    const loc = j.categories?.location || "";
    const dept = j.categories?.team || j.categories?.department || "";
    const empType = j.categories?.commitment || "";
    const workplace = (j.workplaceType || "").toLowerCase();
    return makeJob({
      id: `lever-${slug}-${j.id}`,
      source: "lever",
      company: slug,
      title: j.text,
      location: loc,
      isRemote: workplace === "remote" || inferRemote(loc, j.text),
      department: dept,
      employmentType: empType,
      postedAt: j.createdAt,
      applyUrl: j.hostedUrl || j.applyUrl,
      tags: j.tags || [],
      description: j.descriptionPlain || j.description || "",
      includeDescription,
    });
  });
}

export async function fetchAshby(slug, includeDescription = false) {
  const data = await fetchJsonSafe(
    `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`
  );
  if (!data || !Array.isArray(data.jobs)) return [];
  return data.jobs.map((j) => {
    const loc = j.location || "";
    return makeJob({
      id: `ashby-${slug}-${j.id}`,
      source: "ashby",
      company: slug,
      title: j.title,
      location: loc,
      isRemote: Boolean(j.isRemote) || inferRemote(loc, j.title),
      department: j.department || j.team || "",
      employmentType: j.employmentType || "",
      postedAt: j.publishedAt,
      applyUrl: j.jobUrl || j.applyUrl,
      description: j.descriptionPlain || j.descriptionHtml || "",
      includeDescription,
    });
  });
}

export async function fetchRemoteOK(includeDescription = false) {
  const data = await fetchJsonSafe("https://remoteok.com/api");
  if (!Array.isArray(data)) return [];
  // Element [0] on RemoteOK is a legal/metadata notice without position/company
  return data
    .filter((j) => j && j.position && j.company)
    .map((j) => {
      const salary =
        j.salary_min || j.salary_max
          ? `${j.salary_min || "?"}-${j.salary_max || "?"} USD`
          : null;
      return makeJob({
        id: `remoteok-${j.id}`,
        source: "remoteok",
        company: j.company,
        title: j.position,
        location: j.location || "Remote",
        isRemote: true,
        salary,
        postedAt: j.date || j.epoch,
        applyUrl: j.apply_url || j.url,
        tags: j.tags || [],
        description: j.description || "",
        includeDescription,
      });
    });
}

export async function fetchRemotive(includeDescription = false) {
  const data = await fetchJsonSafe("https://remotive.com/api/remote-jobs?limit=100");
  if (!data || !Array.isArray(data.jobs)) return [];
  return data.jobs.map((j) =>
    makeJob({
      id: `remotive-${j.id}`,
      source: "remotive",
      company: j.company_name,
      title: j.title,
      location: j.candidate_required_location || "Remote",
      isRemote: true,
      department: j.category || "",
      employmentType: j.job_type || "",
      salary: j.salary || null,
      postedAt: j.publication_date,
      applyUrl: j.url,
      tags: j.tags || [],
      description: j.description || "",
      includeDescription,
    })
  );
}

export async function fetchArbeitnow(includeDescription = false) {
  const data = await fetchJsonSafe("https://www.arbeitnow.com/api/job-board-api");
  if (!data || !Array.isArray(data.data)) return [];
  return data.data.map((j) =>
    makeJob({
      id: `arbeitnow-${j.slug}`,
      source: "arbeitnow",
      company: j.company_name,
      title: j.title,
      location: j.location || (j.remote ? "Remote" : ""),
      isRemote: Boolean(j.remote) || inferRemote(j.location, j.title, j.tags),
      employmentType: Array.isArray(j.job_types) ? j.job_types.join(", ") : "",
      postedAt: j.created_at,
      applyUrl: j.url,
      tags: j.tags || [],
      description: j.description || "",
      includeDescription,
    })
  );
}

export async function fetchHimalayas(includeDescription = false) {
  const data = await fetchJsonSafe("https://himalayas.app/jobs/api?limit=50");
  if (!data || !Array.isArray(data.jobs)) return [];
  return data.jobs.map((j, idx) => {
    const salary =
      j.minSalary || j.maxSalary
        ? `${j.minSalary || "?"}-${j.maxSalary || "?"} ${j.currency || "USD"}`
        : null;
    const locs = Array.isArray(j.locationRestrictions) ? j.locationRestrictions.join(", ") : "";
    return makeJob({
      id: `himalayas-${j.guid || j.slug || idx}`,
      source: "himalayas",
      company: j.companyName,
      title: j.title,
      location: locs || "Remote",
      isRemote: true,
      department: Array.isArray(j.categories) ? j.categories[0] || "" : "",
      employmentType: j.employmentType || "",
      salary,
      postedAt: j.pubDate,
      applyUrl: j.applicationLink || j.guid,
      tags: j.categories || [],
      description: j.description || j.excerpt || "",
      includeDescription,
    });
  });
}
