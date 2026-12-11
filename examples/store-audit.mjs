/**
 * Store-intel chain for a Shopify / TikTok Shop agent:
 * domain-intel (DNS + email auth + HTTPS posture) for any storefront domain.
 * Pass a domain:  node examples/store-audit.mjs example.com
 *
 * Also shows the x402 side safely: it reads the paid endpoint's 402
 * challenge and prints the price — without paying anything.
 */
import { callV1, inspectX402Challenge } from "../src/pluck.mjs";

const domain = process.argv[2] || "plucklive.com";
const apiKey = process.env.PLUCK_API_KEY || undefined;
const opts = apiKey ? { apiKey } : {};

const intel = await callV1("domain-intel", { domain }, opts);
console.log(
  "domain-intel:",
  JSON.stringify({
    domain: intel.domain,
    httpsReachable: intel.httpsReachable,
    securityScore: intel.securityScore,
    hasSpf: intel.hasSpf,
    hasDmarc: intel.hasDmarc,
    dnsProvider: intel.dnsProvider,
  }),
);

const challenge = await inspectX402Challenge("domain-intel", { domain });
console.log("x402 challenge (no payment made):", JSON.stringify(challenge));
