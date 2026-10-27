import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BVoizClient } from "../client.js";
import { registerTtsTools } from "./tts.js";
import { registerVoicesTools } from "./voices.js";
import { registerCloningTools } from "./cloning.js";
import { registerAccountTools } from "./account.js";

export function registerTools(server: McpServer, client: BVoizClient) {
  registerTtsTools(server, client);
  registerVoicesTools(server, client);
  registerCloningTools(server, client);
  registerAccountTools(server, client);
}
