import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BVoizClient } from "../client.js";

export function registerResources(server: McpServer, client: BVoizClient) {
  // 1. Dynamic Voices Catalog Resource
  server.resource(
    "voices",
    "bvoiz://voices",
    {
      description: "Danh mục đầy đủ tất cả giọng đọc AI khả dụng trên nền tảng BVoiz",
      mimeType: "application/json",
    },
    async () => {
      try {
        const voices = await client.getVoices();
        return {
          contents: [
            {
              uri: "bvoiz://voices",
              mimeType: "application/json",
              text: JSON.stringify(voices, null, 2),
            },
          ],
        };
      } catch (err: any) {
        return {
          contents: [
            {
              uri: "bvoiz://voices",
              mimeType: "text/plain",
              text: `Error loading voices: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 2. User Account & Credits Resource
  server.resource(
    "account",
    "bvoiz://account",
    {
      description: "Thông tin tài khoản, quyền hạn và số dư credits BVoiz hiện tại",
      mimeType: "application/json",
    },
    async () => {
      try {
        const account = await client.getAccount();
        return {
          contents: [
            {
              uri: "bvoiz://account",
              mimeType: "application/json",
              text: JSON.stringify(account, null, 2),
            },
          ],
        };
      } catch (err: any) {
        return {
          contents: [
            {
              uri: "bvoiz://account",
              mimeType: "text/plain",
              text: `Chưa cấu hình BVOIZ_API_KEY hoặc lỗi kết nối: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 3. Pricing Plans Resource
  server.resource(
    "pricing",
    "bvoiz://pricing",
    {
      description: "Bảng giá và hạn mức các gói cước dịch vụ BVoiz",
      mimeType: "application/json",
    },
    async () => {
      try {
        const plans = await client.getPricingPlans();
        return {
          contents: [
            {
              uri: "bvoiz://pricing",
              mimeType: "application/json",
              text: JSON.stringify(plans, null, 2),
            },
          ],
        };
      } catch (err: any) {
        return {
          contents: [
            {
              uri: "bvoiz://pricing",
              mimeType: "text/plain",
              text: `Error loading pricing plans: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
