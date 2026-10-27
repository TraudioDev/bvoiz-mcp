import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerPrompts(server: McpServer) {
  // 1. Script Polisher for Vietnamese TTS
  server.prompt(
    "bvoiz_script_polisher",
    "Tối ưu hóa và chuẩn hóa văn bản tiếng Việt để đọc TTS tự nhiên, ngắt nghỉ đúng nhịp và chuẩn âm sắc BVoiz.",
    {
      raw_text: z.string().describe("Văn bản gốc cần tối ưu hóa cho giọng đọc AI"),
      style: z
        .string()
        .optional()
        .default("tu_nhien")
        .describe("Phong cách đọc: 'tin_tuc' (trang trọng), 'tu_nhien' (podcast, kể chuyện), 'quang_cao' (nhiệt huyết, nhấn nhá), 'call_center' (chăm sóc khách hàng)"),
    },
    async ({ raw_text, style }) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Bạn là chuyên gia biên tập kịch bản lồng tiếng và giọng đọc AI (Voiceover Script Specialist) cho hệ thống BVoiz.

Hãy xử lý và biên tập lại đoạn văn bản sau để khi đưa vào máy đọc TTS BVoiz đạt hiệu quả truyền cảm và tự nhiên nhất:

VĂN BẢN GỐC:
"""
${raw_text}
"""

PHONG CÁCH MONG MUỐN: ${style}

QUY TẮC CHUẨN HÓA BVOIZ TTS:
1. Thêm dấu phẩy (,) hoặc chấm (.) hợp lý để tạo khoảng dừng tự nhiên (khoảng nghỉ ngắt câu).
2. Phiên âm hoặc viết rõ các từ viết tắt tiếng Việt thông dụng (ví dụ: "TP.HCM" -> "Thành phố Hồ Chí Minh", "VNĐ" -> "đồng", "km/h" -> "ki-lô-mét trên giờ").
3. Viết chữ cho các con số quan trọng, năm, ngày tháng để máy đọc mượt mà (ví dụ: "năm 2026" -> "năm hai nghìn không trăm hai mươi sáu").
4. Xử lý các từ tiếng Anh mượn sao cho người nghe hiểu rõ (hoặc giữ nguyên nếu là thuật ngữ công nghệ phổ biến như AI, Smartphone, Internet).
5. Tránh các câu ghép quá dài không có chỗ lấy hơi.

ĐẦU RA:
1. Kịch bản đã tối ưu (sẵn sàng copy vào công cụ bvoiz_synthesize_speech).
2. Gợi ý giọng đọc BVoiz phù hợp nhất (ID giọng, giới tính, vùng miền).
3. Gợi ý thông số tốc độ (speed) và cao độ (pitch) khuyến nghị.`,
            },
          },
        ],
      };
    }
  );

  // 2. Recommend Voice
  server.prompt(
    "bvoiz_recommend_voice",
    "Tư vấn lựa chọn giọng đọc BVoiz phù hợp nhất dựa trên nội dung, đối tượng khán giả và kênh phát sóng.",
    {
      content_description: z
        .string()
        .describe("Mô tả nội dung video, kịch bản hoặc mục đích sử dụng (ví dụ: video TikTok review công nghệ, podcast tâm sự đêm khuya, tổng đài IVR)"),
      preferred_region: z
        .string()
        .optional()
        .describe("Ưu tiên vùng miền: 'Miền Bắc', 'Miền Nam', 'Miền Trung' hoặc 'Bất kỳ'"),
    },
    async ({ content_description, preferred_region }) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Bạn là cố vấn âm thanh và giọng nói AI của BVoiz.
Dựa trên yêu cầu sau, hãy phân tích và đề xuất 2-3 giọng đọc BVoiz tốt nhất:

- Mô tả nội dung/kênh: ${content_description}
- Vùng miền ưu tiên: ${preferred_region || "Bất kỳ"}

Hãy sử dụng công cụ 'bvoiz_list_voices' hoặc 'bvoiz_search_voices' để tra cứu danh sách giọng đọc mới nhất, sau đó đưa ra bảng so sánh chi tiết:
1. ID giọng đọc (Speaker ID)
2. Tên diễn viên & Đặc trưng chất giọng
3. Lý do phù hợp với nội dung này
4. Thông số đề xuất (speed, pitch, volume)
5. Mẫu câu test thử giọng`,
            },
          },
        ],
      };
    }
  );
}
