import { test } from "node:test";
import assert from "node:assert/strict";
import { v1Url, x402Url, BASE_URL, MCP_URL } from "../src/pluck.mjs";

test("v1Url builds encoded free-preview URLs", () => {
  assert.equal(
    v1Url("score-hook", { hook: "Stop buying bitter matcha" }),
    `${BASE_URL}/api/v1/score-hook?hook=Stop+buying+bitter+matcha`,
  );
  assert.equal(v1Url("/url-markdown"), `${BASE_URL}/api/v1/url-markdown`);
});

test("v1Url skips null/undefined params", () => {
  assert.equal(v1Url("domain-intel", { domain: "a.com", x: null, y: undefined }),
    `${BASE_URL}/api/v1/domain-intel?domain=a.com`);
});

test("x402Url targets the paid rail", () => {
  assert.equal(
    x402Url("seo-meta-audit", { url: "https://example.com" }),
    `${BASE_URL}/api/x402/seo-meta-audit?url=https%3A%2F%2Fexample.com`,
  );
});

test("MCP endpoint is the official Pluck server", () => {
  assert.equal(MCP_URL, "https://plucklive.com/api/mcp");
});
