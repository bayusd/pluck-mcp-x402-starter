/**
 * Minimal Pluck client — zero dependencies, Node >= 20 (built-in fetch).
 *
 * Three ways to call Pluck (https://plucklive.com/agents):
 *   1. Free preview  — GET https://plucklive.com/api/v1/*  (unkeyed, small daily cap)
 *   2. Free eval key — POST /api/keys/free mints a 30-day key (10 calls/day),
 *      then send it as the `x-pluck-key` header.
 *   3. x402 pay-per-call — GET/POST https://plucklive.com/api/x402/* answers
 *      HTTP 402 with a PAYMENT-REQUIRED challenge; an x402-aware client signs
 *      a Base USDC authorization and retries. This starter NEVER pays on its
 *      own: `inspectX402Challenge()` only reads and explains the challenge.
 *      Wire your own signer (e.g. @x402/fetch + viem) behind an explicit
 *      opt-in if you want paid calls.
 */

export const BASE_URL = "https://plucklive.com";
export const MCP_URL = "https://plucklive.com/api/mcp";

/** Build a /api/v1/* URL with encoded query params. */
export function v1Url(path, params = {}) {
  const url = new URL(`/api/v1/${path.replace(/^\//, "")}`, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/** Build an /api/x402/* URL with encoded query params. */
export function x402Url(path, params = {}) {
  const url = new URL(`/api/x402/${path.replace(/^\//, "")}`, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function requestJson(url, { method = "GET", body, apiKey, timeoutMs = 30_000 } = {}) {
  const headers = { Accept: "application/json" };
  if (apiKey) headers["x-pluck-key"] = apiKey;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 500) };
  }
  return { status: res.status, ok: res.ok, data, headers: res.headers };
}

/**
 * Call a free-preview /api/v1/* endpoint. Works unkeyed (small daily cap);
 * pass `apiKey` (from mintFreeKey) to raise the cap.
 */
export async function callV1(path, params = {}, opts = {}) {
  const { status, ok, data } = await requestJson(v1Url(path, params), opts);
  if (!ok) {
    throw new Error(`Pluck /api/v1/${path} -> HTTP ${status}: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

/** Mint a free 30-day evaluation key (10 calls/day). Returns the key string. */
export async function mintFreeKey(email) {
  const { status, ok, data } = await requestJson(`${BASE_URL}/api/keys/free`, {
    method: "POST",
    body: { email },
  });
  if (!ok || !data?.apiKey) {
    throw new Error(`Free key mint failed (HTTP ${status}): ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data.apiKey;
}

/**
 * Read an x402 endpoint's payment challenge WITHOUT paying.
 * Returns a plain summary: price, asset, network, pay-to address, expiry —
 * so an agent (or a human) can decide before any money moves.
 */
export async function inspectX402Challenge(path, params = {}) {
  const url = x402Url(path, params);
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  const headerChallenge =
    res.headers.get("payment-required") || res.headers.get("x-payment-required");
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const accepts = body?.accepts ?? body?.paymentRequirements ?? [];
  const first = Array.isArray(accepts) ? accepts[0] : undefined;
  return {
    url,
    httpStatus: res.status,
    challengeHeaderPresent: Boolean(headerChallenge),
    network: first?.network ?? null,
    asset: first?.asset ?? null,
    amount: first?.maxAmountRequired ?? first?.amount ?? null,
    payTo: first?.payTo ?? null,
    scheme: first?.scheme ?? null,
    description: first?.description ?? body?.error ?? null,
    note: "No payment was made. Pay only through an x402 client you control, after checking amount + payTo.",
  };
}

/** List tools exposed by Pluck's MCP server (JSON-RPC over HTTP). */
export async function listMcpTools() {
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  // Streamable-HTTP MCP may answer as SSE ("data: {...}") or plain JSON.
  const jsonText = text.startsWith("event:") || text.includes("\ndata:")
    ? text.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("")
    : text;
  const parsed = JSON.parse(jsonText);
  return parsed?.result?.tools ?? parsed;
}
