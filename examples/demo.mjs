/**
 * End-to-end demo: three free Pluck calls an ecommerce agent would chain.
 *   1. score-hook     — will this TikTok opening hook hold viewers?
 *   2. url-markdown   — read a product page as clean Markdown + price
 *   3. seo-meta-audit — technical SEO / AI-search readiness of a store page
 *
 * Run:  node examples/demo.mjs
 * Optional: PLUCK_API_KEY=plk1... node examples/demo.mjs   (raises the daily cap)
 */
import { callV1 } from "../src/pluck.mjs";

const apiKey = process.env.PLUCK_API_KEY || undefined;
const opts = apiKey ? { apiKey } : {};

const hook = await callV1("score-hook", { hook: "Stop buying bitter matcha" }, opts);
console.log("score-hook:", JSON.stringify(hook));

const page = await callV1(
  "url-markdown",
  { url: "https://plucklive.com/for/skincare" },
  opts,
);
console.log(
  "url-markdown:",
  JSON.stringify({ title: page.title, price: page.price, headings: page.headings }),
);

const audit = await callV1("seo-meta-audit", { url: "https://plucklive.com" }, opts);
console.log(
  "seo-meta-audit:",
  JSON.stringify({ score: audit.seoGeoScore, grade: audit.grade, fixes: audit.fixes?.slice(0, 3) }),
);
