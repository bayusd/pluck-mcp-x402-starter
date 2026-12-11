/**
 * List the tools on Pluck's MCP server (official registry: com.plucklive/pluck)
 * without installing anything — plain JSON-RPC over HTTPS.
 *
 * Run:  node examples/mcp-tools.mjs
 */
import { listMcpTools } from "../src/pluck.mjs";

const tools = await listMcpTools();
if (Array.isArray(tools)) {
  console.log(`Pluck MCP exposes ${tools.length} tools:`);
  for (const t of tools) console.log(`- ${t.name}: ${(t.description || "").slice(0, 90)}`);
} else {
  console.log(JSON.stringify(tools).slice(0, 2000));
}
