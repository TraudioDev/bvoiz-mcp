import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BVoizClient } from "../client.js";

export function registerCloningTools(server: McpServer, client: BVoizClient) {
  // 1. List Cloned Voices
  server.tool(
    "bvoiz_list_cloned_voices",
    "Lấy danh sách các giọng nói nhân bản (Voice Clones) do người dùng tạo trong tài khoản BVoiz.",
    {
      api_key: z.string().optional().describe("BVoiz API Key nếu muốn ghi đè biến môi trường"),
    },
    async ({ api_key }) => {
      try {
        const voices = await client.listClonedVoices(api_key);
        const formatted = voices.map((v) => ({
          id: v.id,
          name: v.name,
          gender: v.gender,
          language: v.language || "vi",
          locale: v.locale || "vi-VN",
          reference_language: v.reference_language || "auto",
          detected_language: v.detected_language,
          ref_text: v.ref_text,
          audio_url: v.audio_url || v.sample_audio_url,
          created_at: v.created_at,
        }));
        return {
          content: [
            {
              type: "text",
              text: `Danh sách giọng nhân bản (${voices.length} giọng):\n\n\`\`\`json\n${JSON.stringify(
                formatted,
                null,
                2
              )}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không thể tải danh sách giọng nhân bản: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 2. Create Voice Clone
  server.tool(
    "bvoiz_clone_voice",
    "Tạo giọng nói nhân bản (Voice Clone) mới từ file âm thanh mẫu (5-15 giây, WAV/MP3/M4A/FLAC) trên máy cục bộ. Hỗ trợ nhận diện ngôn ngữ mẫu (reference_language) tiếng Việt hoặc tiếng Anh.",
    {
      name: z.string().describe("Tên đặt cho giọng nói nhân bản mới (tối đa 50 ký tự)"),
      audio_file_path: z
        .string()
        .describe("Đường dẫn file âm thanh mẫu giọng nói (ví dụ: 'E:/samples/my_voice.wav')"),
      gender: z.enum(["Nam", "Nữ"]).optional().default("Nam").describe("Giới tính của giọng đọc: 'Nam' hoặc 'Nữ'"),
      reference_language: z
        .enum(["auto", "vi", "en"])
        .optional()
        .default("auto")
        .describe("Ngôn ngữ của file âm thanh mẫu: 'auto' (tự động nhận diện), 'vi' (tiếng Việt), hoặc 'en' (tiếng Anh). Mặc định 'auto'."),
      language: z
        .enum(["vi", "en"])
        .optional()
        .describe("Ngôn ngữ thiết lập cho giọng đọc ('vi' hoặc 'en')"),
      locale: z
        .enum(["vi-VN", "en-US"])
        .optional()
        .describe("Mã locale ('vi-VN' hoặc 'en-US')"),
      ref_text: z
        .string()
        .optional()
        .describe("Nội dung câu nói xuất hiện trong file âm thanh mẫu (giúp cải thiện độ chuẩn xác và ngữ điệu)"),
      api_key: z.string().optional().describe("BVoiz API Key"),
    },
    async ({ name, audio_file_path, gender, reference_language, language, locale, ref_text, api_key }) => {
      try {
        const voice = await client.createCloneVoice(
          {
            name,
            gender,
            audioFilePath: audio_file_path,
            refText: ref_text,
            referenceLanguage: reference_language,
            language,
            locale,
          },
          api_key
        );

        return {
          content: [
            {
              type: "text",
              text: `Đã nhân bản giọng nói thành công!\n- Tên giọng: ${voice.name}\n- Mã Clone ID: ${voice.id}\n- Ngôn ngữ mẫu: ${voice.reference_language || reference_language || "auto"}\n\n\`\`\`json\n${JSON.stringify(
                voice,
                null,
                2
              )}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi khi tạo giọng nhân bản: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 3. Test Cloned Voice
  server.tool(
    "bvoiz_test_cloned_voice",
    "Đọc thử một đoạn văn bản ngắn bằng giọng nói nhân bản (Clone Voice ID) để kiểm tra chất lượng. Hỗ trợ chỉ định ngôn ngữ và locale đọc thử.",
    {
      clone_id: z.string().describe("Mã Clone Voice ID cần kiểm tra"),
      text: z.string().describe("Nội dung văn bản cần đọc thử"),
      language: z
        .enum(["vi", "en"])
        .optional()
        .describe("Ngôn ngữ đọc thử ('vi' hoặc 'en')"),
      locale: z
        .enum(["vi-VN", "en-US"])
        .optional()
        .describe("Mã locale đọc thử ('vi-VN' hoặc 'en-US')"),
      save_to_file: z.string().optional().describe("Đường dẫn file trên máy để lưu âm thanh sinh ra"),
      api_key: z.string().optional().describe("BVoiz API Key"),
    },
    async ({ clone_id, text, language, locale, save_to_file, api_key }) => {
      try {
        const result = await client.testCloneVoice(clone_id, text, {
          language,
          locale,
          apiKey: api_key,
        });

        let localSavedPath: string | undefined;
        if (save_to_file && result.audio_url) {
          try {
            localSavedPath = await client.downloadAudioFile(result.r2_url || result.audio_url, save_to_file);
          } catch (dlErr: any) {
            localSavedPath = `Không thể tải file: ${dlErr.message}`;
          }
        }

        return {
          content: [
            {
              type: "text",
              text: `Đọc thử giọng nhân bản thành công!\n- Clone ID: ${clone_id}\n- Ngôn ngữ: ${result.language || language || "vi"}\n- Audio URL: ${
                result.r2_url || result.audio_url
              }${localSavedPath ? `\n- Đã lưu tại: ${localSavedPath}` : ""}\n\n\`\`\`json\n${JSON.stringify(
                result,
                null,
                2
              )}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi khi thử giọng nhân bản: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 4. Delete Cloned Voice
  server.tool(
    "bvoiz_delete_cloned_voice",
    "Xóa một giọng nói nhân bản khỏi tài khoản BVoiz.",
    {
      clone_id: z.string().describe("Mã Clone ID cần xóa"),
      api_key: z.string().optional().describe("BVoiz API Key"),
    },
    async ({ clone_id, api_key }) => {
      try {
        await client.deleteCloneVoice(clone_id, api_key);
        return {
          content: [
            {
              type: "text",
              text: `Đã xóa giọng nhân bản ${clone_id} thành công.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không thể xóa giọng nhân bản: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
