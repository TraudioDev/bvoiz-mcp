/**
 * Example demonstrating how to connect to BVoiz MCP Server via Stdio transport
 * and synthesize Vietnamese speech.
 * 
 * Run: node examples/sample_synthesize.js
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverScript = path.resolve(__dirname, "../dist/index.js");

async function main() {
  console.log("Connecting to BVoiz MCP Server...");
  const transport = new StdioClientTransport({
    command: "node",
    args: [serverScript],
    env: {
      ...process.env,
      // BVOIZ_API_KEY: "bv_live_your_api_key_here",
      BVOIZ_BASE_URL: process.env.BVOIZ_BASE_URL || "https://bvoiz.com",
    },
  });

  const client = new Client({ name: "bvoiz-example-client", version: "1.0.0" }, { capabilities: {} });
  await client.connect(transport);

  console.log("\n1. Listing available voices...");
  const voicesRes = await client.callTool({
    name: "bvoiz_list_voices",
    arguments: { popular_only: true },
  });
  console.log(voicesRes.content[0].text.substring(0, 300) + "...\n");

  console.log("2. Synthesizing demo speech...");
  const synthRes = await client.callTool({
    name: "bvoiz_demo_synthesize",
    arguments: {
      text: "Xin chào! Đây là âm thanh giọng đọc AI từ hệ thống BVoiz qua giao thức Model Context Protocol.",
      speaker_id: "bvoiz_nam_mb_muu_luoc",
    },
  });
  console.log(synthRes.content[0].text);

  await client.close();
  console.log("\nDone!");
}

main().catch(console.error);
