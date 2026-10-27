#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { BVoizClient } from "./client.js";
import { registerTools } from "./tools/index.js";
import { registerResources } from "./resources/index.js";
import { registerPrompts } from "./prompts/index.js";

async function main() {
  const server = new McpServer({
    name: "bvoiz-mcp",
    version: "1.0.0",
  });

  const client = new BVoizClient();

  // Register all capabilities
  registerTools(server, client);
  registerResources(server, client);
  registerPrompts(server);

  // Connect to stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log to stderr so we do not pollute stdout JSON-RPC stream
  console.error(
    `[BVoiz MCP Server] Running on stdio transport. Base URL: ${client.getBaseUrl()}${
      client.getApiKey() ? " (API Key configured)" : " (No API Key - Demo & Public mode only)"
    }`
  );
}

main().catch((err) => {
  console.error("[BVoiz MCP Server Fatal Error]:", err);
  process.exit(1);
});
