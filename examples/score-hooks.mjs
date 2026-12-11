/**
 * Rank several TikTok opening hooks with Pluck's Jev retention scorer,
 * then print the winner — the loop a TikTok Shop agent runs before filming.
 *
 * Run:  node examples/score-hooks.mjs
 */
import { callV1 } from "../src/pluck.mjs";

const apiKey = process.env.PLUCK_API_KEY || undefined;
const opts = apiKey ? { apiKey } : {};

const hooks = [
  "Stop buying bitter matcha",
  "POV: your 3pm slump finally ends",
  "I tried the viral serum for 30 days",
  "Nobody talks about this skincare mistake",
];

const scored = [];
for (const hook of hooks) {
  const r = await callV1("score-hook", { hook }, opts);
  scored.push({ hook, score: r.score, verdict: r.verdict, latencyMs: r.latencyMs });
  console.log(`${r.score.toFixed(2)}  ${r.verdict.padEnd(8)}  ${hook}`);
}

scored.sort((a, b) => b.score - a.score);
console.log("\nWinner:", JSON.stringify(scored[0]));
