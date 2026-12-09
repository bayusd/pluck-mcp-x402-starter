#!/usr/bin/env python3
"""Pluck MCP + x402 starter agent.

A small, dependency-free (stdlib only) example agent that talks to Pluck
(https://plucklive.com) three ways:

1. Free preview mirrors  -> GET  https://plucklive.com/api/v1/<endpoint>
2. Paid x402 routes      -> GET  https://plucklive.com/api/x402/<endpoint>
   (an unpaid call returns a real HTTP 402 x402 v2 / Tempo MPP challenge;
   this starter inspects and decodes that challenge instead of paying)
3. MCP server            -> POST https://plucklive.com/api/mcp
   (Streamable HTTP JSON-RPC: initialize, tools/list, tools/call)

Usage:
    python3 pluck_agent.py score-hook "Stop scrolling, this foam took 3 seconds" "Uji Matcha"
    python3 pluck_agent.py email-verify hello@plucklive.com
    python3 pluck_agent.py domain-intel plucklive.com
    python3 pluck_agent.py url-markdown https://plucklive.com/for/skincare
    python3 pluck_agent.py challenge shopify-extract "https://plucklive.com/for/skincare"
    python3 pluck_agent.py mcp-tools
    python3 pluck_agent.py mcp-call verify_email '{"email": "hello@plucklive.com"}'
    python3 pluck_agent.py demo

Built as an open-source example for a Pluck Taskmarket bounty.
"""

import base64
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://plucklive.com"
UA = {"User-Agent": "pluck-mcp-x402-starter/1.0"}


def http_get(url):
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, dict(resp.headers), resp.read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", "ignore")


def http_post_json(url, payload):
    data = json.dumps(payload).encode()
    headers = dict(UA, **{"Content-Type": "application/json",
                           "Accept": "application/json, text/event-stream"})
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            return resp.status, resp.read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "ignore")


def preview(endpoint, params):
    qs = urllib.parse.urlencode(params)
    status, _headers, body = http_get(f"{BASE}/api/v1/{endpoint}?{qs}")
    print(f"GET /api/v1/{endpoint}?{qs} -> HTTP {status}")
    print(body)
    return body


def challenge(endpoint, target_url):
    """Call a paid x402 route unpaid and decode the 402 challenge."""
    qs = urllib.parse.urlencode({"url": target_url})
    status, headers, _body = http_get(f"{BASE}/api/x402/{endpoint}?{qs}")
    print(f"GET /api/x402/{endpoint} -> HTTP {status}")
    raw = headers.get("Payment-Required") or headers.get("payment-required")
    if raw:
        padded = raw + "=" * (-len(raw) % 4)
        try:
            decoded = json.loads(base64.b64decode(padded))
            accepts = (decoded.get("accepts") or [{}])[0]
            print(f"x402Version={decoded.get('x402Version')} "
                  f"scheme={accepts.get('scheme')} network={accepts.get('network')} "
                  f"amount={accepts.get('amount')} asset={accepts.get('asset')} "
                  f"payTo={accepts.get('payTo')}")
        except Exception as exc:  # keep the starter honest about parse failures
            print(f"(could not decode Payment-Required header: {exc})")
    www = headers.get("Www-Authenticate") or headers.get("www-authenticate") or ""
    if "tempo" in www:
        print("Tempo MPP alternative present in WWW-Authenticate (method=\"tempo\")")
    print("Next step for a paying agent: sign the exact-scheme payment for the "
          "amount above, retry with the payment header, receive HTTP 200.")


def mcp(method, params=None, req_id=1):
    payload = {"jsonrpc": "2.0", "id": req_id, "method": method, "params": params or {}}
    status, body = http_post_json(f"{BASE}/api/mcp", payload)
    print(f"MCP {method} -> HTTP {status}")
    print(body[:4000])
    return body


def demo():
    print("=== Pluck starter demo (live) ===")
    preview("score-hook", {"hook": "Stop scrolling, this matcha foam took 3 seconds",
                           "product": "Uji Matcha"})
    preview("email-verify", {"email": "hello@plucklive.com"})
    challenge("shopify-extract", "https://plucklive.com/for/skincare")
    mcp("initialize", {"protocolVersion": "2024-11-05", "capabilities": {},
                       "clientInfo": {"name": "pluck-starter", "version": "1.0"}}, 1)
    mcp("tools/call", {"name": "verify_email",
                       "arguments": {"email": "hello@plucklive.com"}}, 3)


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    cmd = argv[1]
    if cmd == "score-hook":
        preview("score-hook", {"hook": argv[2], "product": argv[3] if len(argv) > 3 else ""})
    elif cmd == "email-verify":
        preview("email-verify", {"email": argv[2]})
    elif cmd == "domain-intel":
        preview("domain-intel", {"domain": argv[2]})
    elif cmd == "url-markdown":
        preview("url-markdown", {"url": argv[2]})
    elif cmd == "challenge":
        challenge(argv[2], argv[3])
    elif cmd == "mcp-tools":
        mcp("tools/list", {}, 2)
    elif cmd == "mcp-call":
        mcp("tools/call", {"name": argv[2], "arguments": json.loads(argv[3])}, 3)
    elif cmd == "demo":
        demo()
    else:
        print(f"unknown command: {cmd}")
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
