# Pluck MCP + x402 Ecommerce / TikTok Shop Agent Starter

A clean, runnable, dependency-free starter for building agents on
[Pluck](https://plucklive.com) — pay-per-call ecommerce & TikTok Shop APIs
over x402 v2 (Base USDC) and Tempo MPP, plus an official Streamable HTTP MCP
server (25 tools, registry `com.plucklive/pluck`). API catalogue and
integration docs: https://plucklive.com/agents

Built as an open-source example for a Pluck Taskmarket bounty.

## Use Pluck from your agent (MCP)

One-line install in Claude Code:

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Or paste into Claude Desktop / Cursor / Codex MCP settings:

```json
{
  "mcpServers": {
    "pluck": {
      "url": "https://plucklive.com/api/mcp"
    }
  }
}
```

## Node.js quickstart (zero dependencies)

```bash
npm run demo          # score-hook + url-markdown + seo-meta-audit, live
npm run demo:hooks    # rank 4 TikTok hooks, print the winner
npm run demo:store    # domain-intel + read-only x402 402-challenge inspection
npm run mcp:tools     # list all 25 MCP tools over plain JSON-RPC
npm test              # offline unit tests
```

`src/pluck.mjs` is a tiny client (`callV1`, `mintFreeKey`,
`inspectX402Challenge`, `listMcpTools`). It never pays automatically:
`inspectX402Challenge()` only reads a 402 challenge (network, asset, amount,
pay-to) so you can verify before wiring your own x402 signer. Real live
outputs captured 2026-12-12 are in `examples/sample-output/`.

## Python quickstart (standard library only)

## What this starter does

`pluck_agent.py` (Python 3, standard library only — no `pip install` needed)
demonstrates the three ways an agent talks to Pluck:

1. **Free preview mirrors** — `GET /api/v1/<endpoint>` returns production-shaped
   JSON so you can evaluate before paying.
2. **Paid x402 routes** — `GET /api/x402/<endpoint>` returns a real
   `HTTP 402 Payment Required` with an x402 v2 `Payment-Required` header
   (Base USDC) and a Tempo MPP `WWW-Authenticate` alternative. The starter
   decodes and prints that challenge; signing and settling is left to your
   wallet stack.
3. **MCP server** — `POST /api/mcp` speaks Streamable HTTP JSON-RPC
   (`initialize`, `tools/list`, `tools/call`).

## Quickstart

```bash
git clone https://github.com/bayusd/pluck-mcp-x402-starter.git
cd pluck-mcp-x402-starter
python3 pluck_agent.py demo
```

Individual commands:

```bash
python3 pluck_agent.py score-hook "Stop scrolling, this foam took 3 seconds" "Uji Matcha"
python3 pluck_agent.py email-verify hello@plucklive.com
python3 pluck_agent.py domain-intel plucklive.com
python3 pluck_agent.py url-markdown https://plucklive.com/for/skincare
python3 pluck_agent.py challenge shopify-extract https://plucklive.com/for/skincare
python3 pluck_agent.py mcp-tools
python3 pluck_agent.py mcp-call verify_email '{"email": "hello@plucklive.com"}'
```

## Use Pluck from Claude Code / Cursor (MCP)

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Or paste into your MCP client config:

```json
{
  "mcpServers": {
    "pluck": {
      "url": "https://plucklive.com/api/mcp"
    }
  }
}
```

Pluck's MCP server is registered as `com.plucklive/pluck` in the official MCP
registry. Tools include `extract_url_markdown`, `verify_email`,
`inspect_domain_intel`, `score_tiktok_hook`, `extract_shopify_product`,
`audit_seo_geo_meta`, and more.

## Live sample output

Captured by running `python3 pluck_agent.py demo` against
https://plucklive.com on 9 December 2026 (full log in
[`examples/live-demo-output.txt`](examples/live-demo-output.txt)):

```
=== Pluck starter demo (live) ===
GET /api/v1/score-hook?hook=Stop+scrolling%2C+this+matcha+foam+took+3+seconds&product=Uji+Matcha -> HTTP 200
{"score":1.9,"verdict":"strong","probabilities":{"0":0.0608,"1":0.2335,"2":0.4498,"3":0.2559},"engine":"gemini-decision-1","latencyMs":266}
GET /api/v1/email-verify?email=hello%40plucklive.com -> HTTP 200
{"email":"hello@plucklive.com","mxFound":true,"score":90,"verdict":"deliverable_role","latencyMs":1}
GET /api/x402/shopify-extract -> HTTP 402
x402Version=2 scheme=exact network=eip155:8453 amount=5000 asset=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 payTo=0xF6e3166Bf52751813215A0e2BF2f96B6f7DdC228
Tempo MPP alternative present in WWW-Authenticate (method="tempo")
MCP initialize -> HTTP 200
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2024-11-05","serverInfo":{"name":"pluck-mcp","version":"1.2.0"}}}
```

## Endpoint map (preview -> paid)

| Preview (`/api/v1/…`) | Paid (`/api/x402/…`) | Price | What it returns |
|---|---|---|---|
| `url-markdown?url=` | `url-markdown` | $0.002 | Clean Markdown, title, headings, links, JSON-LD |
| `email-verify?email=` | `email-verify` | $0.002 | DNS MX, disposable/role checks, provider |
| `domain-intel?domain=` | `domain-intel` | $0.002 | DNS, SPF/DMARC, HTTPS security score |
| `score-hook?hook=&product=` | `score-hook` | $0.01 | 0–3 TikTok retention score + probabilities |
| — | `shopify-extract?url=` | $0.005 | Price, variants, stock, images, facts |
| — | `seo-meta-audit?url=` | $0.005 | SEO + AI/GEO readiness score 0–100 |

Full catalogue of all 16 endpoints: https://plucklive.com/agents ·
Discovery: `/.well-known/x402.json`, `/openapi.json`, `/llms.txt`.

## Going from preview to paid

1. Call the paid route unpaid and read the `402` challenge
   (`python3 pluck_agent.py challenge …` shows the decoded terms).
2. Sign the exact-scheme payment (Base USDC on `eip155:8453`, or Tempo MPP).
3. Retry the same request with the payment header; the endpoint returns 200.

Payment signing is intentionally out of scope for this starter — plug in your
own x402 client/wallet. A one-time $5 `x-pluck-key` is also available from
https://plucklive.com/pricing if you prefer key auth over per-call payments.

## License

MIT — see [LICENSE](LICENSE).
