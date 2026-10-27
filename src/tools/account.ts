import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BVoizClient } from "../client.js";

export function registerAccountTools(server: McpServer, client: BVoizClient) {
  // 1. Get Account Info
  server.tool(
    "bvoiz_get_account",
    "Xem thông tin tài khoản BVoiz, số dư credits hiện tại, email, quyền hạn và trạng thái tài khoản.",
    {
      api_key: z.string().optional().describe("BVoiz API Key nếu muốn kiểm tra tài khoản cụ thể"),
    },
    async ({ api_key }) => {
      try {
        const user = await client.getAccount(api_key);
        return {
          content: [
            {
              type: "text",
              text: `Thông tin tài khoản BVoiz:\n- Email: ${user.email}\n- Số dư Credits: ${user.credits?.toLocaleString("vi-VN") || 0}\n- Vai trò: ${
                user.role || "user"
              }\n- Trạng thái: ${user.status || "active"}\n\n\`\`\`json\n${JSON.stringify(user, null, 2)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không thể lấy thông tin tài khoản: ${err.message}\n\nHướng dẫn: Bạn cần cung cấp BVOIZ_API_KEY hợp lệ trong môi trường hoặc qua tham số 'api_key'. Lấy key tại: https://bvoiz.com/account`,
            },
          ],
        };
      }
    }
  );

  // 2. Get Synthesis History
  server.tool(
    "bvoiz_get_history",
    "Lấy danh sách lịch sử các lần tạo âm thanh gần nhất của tài khoản.",
    {
      limit: z.number().min(1).max(100).optional().default(10).describe("Số lượng bản ghi lịch sử tối đa (mặc định 10)"),
      api_key: z.string().optional().describe("BVoiz API Key"),
    },
    async ({ limit, api_key }) => {
      try {
        const historyData = await client.getHistory(limit, api_key);
        return {
          content: [
            {
              type: "text",
              text: `Lịch sử tạo âm thanh:\n\`\`\`json\n${JSON.stringify(historyData, null, 2)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi khi lấy lịch sử tạo âm thanh: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 3. Get Pricing Plans
  server.tool(
    "bvoiz_get_pricing_plans",
    "Xem bảng giá các gói cước credits BVoiz, quyền lợi và thông tin nạp tiền bằng VietQR Napas 247.",
    {},
    async () => {
      try {
        const plans = await client.getPricingPlans();
        return {
          content: [
            {
              type: "text",
              text: `Bảng giá các gói cước BVoiz AI:\n\n\`\`\`json\n${JSON.stringify(
                plans,
                null,
                2
              )}\n\`\`\`\n\nĐể nạp credits hoặc nâng cấp gói, người dùng có thể tạo đơn hàng VietQR tại https://bvoiz.com/pricing`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không thể tải bảng giá BVoiz: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
