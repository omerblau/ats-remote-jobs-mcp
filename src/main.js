import { Actor } from "apify";
import { aggregateJobs } from "./aggregator.js";

await Actor.init();

const input = (await Actor.getInput()) || {};
console.log("Starting ats-remote-jobs-mcp with input:", JSON.stringify(input));

const summary = await aggregateJobs(input);
console.log(
  `Aggregated ${summary.totalRaw} raw -> ${summary.totalDeduped} deduped -> ${summary.returned} matching jobs.`,
  "Breakdown:",
  JSON.stringify(summary.bySource)
);

const BATCH_SIZE = 25;
let pushed = 0;

for (let i = 0; i < summary.jobs.length; i += BATCH_SIZE) {
  const batch = summary.jobs.slice(i, i + BATCH_SIZE);
  const chargeResult = await Actor.pushData(batch, "job-result");
  pushed += batch.length;
  if (chargeResult?.eventChargeLimitReached) {
    console.log(`User spending limit reached after pushing ${pushed} jobs. Stopping cleanly.`);
    break;
  }
}

console.log(`Done. Total jobs pushed to dataset: ${pushed}`);
await Actor.exit();
