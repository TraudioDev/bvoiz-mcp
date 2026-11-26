import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerPrompts(server: McpServer) {
  // 1. Script Polisher for Multilingual TTS (Vietnamese & English)
  server.prompt(
    "bvoiz_script_polisher",
    "Tối ưu hóa và chuẩn hóa văn bản (tiếng Việt hoặc tiếng Anh) để đọc TTS tự nhiên, ngắt nghỉ đúng nhịp và chuẩn âm sắc BVoiz. Bảo toàn ngôn ngữ gốc của kịch bản, không ép buộc dịch sang tiếng Việt.",
    {
      raw_text: z.string().describe("Văn bản gốc cần tối ưu hóa cho giọng đọc AI"),
      language: z
        .enum(["vi", "en"])
        .optional()
        .default("vi")
        .describe("Ngôn ngữ của văn bản: 'vi' (tiếng Việt, mặc định) hoặc 'en' (tiếng Anh). BẢO TOÀN ngôn ngữ gốc, KHÔNG tự ý dịch kịch bản tiếng Anh sang tiếng Việt."),
      style: z
        .string()
        .optional()
        .default("tu_nhien")
        .describe("Phong cách đọc: 'tin_tuc' (trang trọng), 'tu_nhien' (podcast, kể chuyện), 'quang_cao' (nhiệt huyết, nhấn nhá), 'call_center' (chăm sóc khách hàng)"),
    },
    async ({ raw_text, language, style }) => {
      const isEnglish = language === "en";

      const promptInstruction = isEnglish
        ? `You are an AI Voiceover Script Specialist for the BVoiz TTS Platform.

Please polish and optimize the following English text for natural, engaging text-to-speech reading with BVoiz AI:

ORIGINAL SCRIPT:
"""
${raw_text}
"""

DESIRED STYLE: ${style}
TARGET LANGUAGE: English (${language})

CRITICAL MULTILINGUAL RULES:
1. PRESERVE THE ORIGINAL LANGUAGE: DO NOT translate this English script into Vietnamese. Keep the output 100% in English.
2. Punctuation & Pauses: Insert commas, periods, or dashes to create natural breathing pauses and cadence.
3. Pronunciation & Acronyms: Spell out or clarify ambiguous acronyms, units, and symbols (e.g., "AI" -> "A.I.", "$50" -> "fifty dollars", "e.g." -> "for example").
4. Numbers & Dates: Format numbers, years, and dates into spoken words where appropriate for seamless narration.
5. Avoid overly long run-on sentences without breathing points.

OUTPUT REQUIREMENTS:
1. Polished English script (ready for bvoiz_synthesize_speech with language="en").
2. Recommended English speaker (e.g., bvoiz_en_guy, bvoiz_en_jenny, or bvoiz_en_marcus).
3. Recommended speed and pitch settings.`
        : `Bạn là chuyên gia biên tập kịch bản lồng tiếng và giọng đọc AI (Voiceover Script Specialist) cho hệ thống BVoiz.

Hãy xử lý và biên tập lại đoạn văn bản sau để khi đưa vào máy đọc TTS BVoiz đạt hiệu quả truyền cảm và tự nhiên nhất:

VĂN BẢN GỐC:
"""
${raw_text}
"""

PHONG CÁCH MONG MUỐN: ${style}
NGÔN NGỮ ĐÍCH: Tiếng Việt (${language})

QUY TẮC CHUẨN HÓA BVOIZ TTS:
1. BẢO TOÀN NGÔN NGỮ: Giữ đúng ngôn ngữ đích của kịch bản (${language}). Không tự ý dịch sang ngôn ngữ khác.
2. Thêm dấu phẩy (,) hoặc chấm (.) hợp lý để tạo khoảng dừng tự nhiên (khoảng nghỉ ngắt câu).
3. Phiên âm hoặc viết rõ các từ viết tắt thông dụng (ví dụ: "TP.HCM" -> "Thành phố Hồ Chí Minh", "VNĐ" -> "đồng", "km/h" -> "ki-lô-mét trên giờ").
4. Viết chữ cho các con số quan trọng, năm, ngày tháng để máy đọc mượt mà (ví dụ: "năm 2026" -> "năm hai nghìn không trăm hai mươi sáu").
5. Giữ nguyên thuật ngữ tiếng Anh mượn phổ biến (AI, Smartphone, Marketing) hoặc phiên âm phù hợp.
6. Tránh các câu ghép quá dài không có chỗ lấy hơi.

ĐẦU RA:
1. Kịch bản đã tối ưu (sẵn sàng đưa vào công cụ bvoiz_synthesize_speech với language="${language}").
2. Gợi ý giọng đọc BVoiz phù hợp nhất (ID giọng, giới tính, vùng miền, supported_languages).
3. Gợi ý thông số tốc độ (speed) và cao độ (pitch) khuyến nghị.`;

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: promptInstruction,
            },
          },
        ],
      };
    }
  );

  // 2. Recommend Voice
  server.prompt(
    "bvoiz_recommend_voice",
    "Tư vấn lựa chọn giọng đọc BVoiz phù hợp nhất dựa trên nội dung, ngôn ngữ mục tiêu ('vi' hoặc 'en'), đối tượng khán giả và kênh phát sóng.",
    {
      content_description: z
        .string()
        .describe("Mô tả nội dung video, kịch bản hoặc mục đích sử dụng (ví dụ: video TikTok review công nghệ, English tech podcast, YouTube documentary)"),
      language: z
        .enum(["vi", "en"])
        .optional()
        .default("vi")
        .describe("Ngôn ngữ đích mong muốn: 'vi' (tiếng Việt) hoặc 'en' (tiếng Anh). Chọn đúng giọng có supported_languages chứa ngôn ngữ này."),
      preferred_region: z
        .string()
        .optional()
        .describe("Ưu tiên vùng miền: 'Miền Bắc', 'Miền Nam', 'Miền Trung', 'US', 'UK', hoặc 'Bất kỳ'"),
    },
    async ({ content_description, language, preferred_region }) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Bạn là cố vấn âm thanh và giọng nói AI của BVoiz.
Dựa trên yêu cầu sau, hãy phân tích và đề xuất 2-3 giọng đọc BVoiz tốt nhất:

- Mô tả nội dung/kênh: ${content_description}
- Ngôn ngữ yêu cầu: ${language === "en" ? "Tiếng Anh (English - 'en')" : "Tiếng Việt (Vietnamese - 'vi')"}
- Vùng miền ưu tiên: ${preferred_region || "Bất kỳ"}

LƯU Ý QUAN TRỌNG:
Hãy sử dụng công cụ 'bvoiz_list_voices' với tham số language="${language}" để tra cứu danh sách giọng đọc hỗ trợ ngôn ngữ này (kiểm tra trường supported_languages).
TUYỆT ĐỐI KHÔNG ép buộc chọn giọng tiếng Việt cho kịch bản/nội dung tiếng Anh.

Đưa ra bảng so sánh chi tiết:
1. ID giọng đọc (Speaker ID)
2. Tên diễn viên & Đặc trưng chất giọng
3. Ngôn ngữ hỗ trợ (supported_languages)
4. Lý do phù hợp với nội dung này
5. Thông số đề xuất (speed, pitch, volume)
6. Mẫu câu test thử giọng (đúng theo ngôn ngữ ${language})`,
            },
          },
        ],
      };
    }
  );
}
