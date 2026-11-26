import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BVoizClient } from "../client.js";

export function registerTtsTools(server: McpServer, client: BVoizClient) {
  // 1. Synthesize Speech (Full TTS)
  server.tool(
    "bvoiz_synthesize_speech",
    "Chuyển đổi văn bản thành giọng nói AI tự nhiên (Vietnamese & English Multilingual Text-to-Speech) sử dụng nền tảng BVoiz AI. Hỗ trợ chọn ngôn ngữ ('vi' hoặc 'en'), locale ('vi-VN' hoặc 'en-US'), điều chỉnh tốc độ, cao độ, âm lượng, định dạng file, và tùy chọn lưu file cục bộ.",
    {
      text: z.string().describe("Nội dung văn bản cần chuyển thành giọng nói"),
      speaker_id: z
        .string()
        .optional()
        .describe(
          "ID giọng đọc (ví dụ: 'bvoiz_nam_mb_muu_luoc', 'bvoiz_nu_mn_ngan_nguyen_sang_trong', 'bvoiz_en_guy'). Dùng công cụ bvoiz_list_voices để tra cứu giọng đọc và các ngôn ngữ được hỗ trợ (supported_languages)."
        ),
      language: z
        .enum(["vi", "en"])
        .optional()
        .default("vi")
        .describe("Ngôn ngữ đọc: 'vi' (tiếng Việt, mặc định) hoặc 'en' (tiếng Anh). Bảo toàn ngôn ngữ người dùng yêu cầu, không tự ý dịch sang tiếng Việt."),
      locale: z
        .enum(["vi-VN", "en-US"])
        .optional()
        .describe("Mã locale: 'vi-VN' (mặc định nếu language='vi') hoặc 'en-US' (mặc định nếu language='en')"),
      speed: z
        .number()
        .min(0.5)
        .max(2.0)
        .optional()
        .default(1.0)
        .describe("Tốc độ đọc từ 0.5 (chậm) đến 2.0 (nhanh). Mặc định 1.0"),
      pitch: z
        .number()
        .min(0.5)
        .max(1.5)
        .optional()
        .default(1.0)
        .describe("Cao độ giọng nói từ 0.5 (trầm) đến 1.5 (cao). Mặc định 1.0"),
      volume: z
        .number()
        .min(0)
        .max(100)
        .optional()
        .default(100)
        .describe("Âm lượng giọng đọc từ 0 đến 100. Mặc định 100"),
      audio_type: z
        .enum(["mp3", "wav"])
        .optional()
        .default("mp3")
        .describe("Định dạng âm thanh đầu ra: 'mp3' hoặc 'wav'. Mặc định 'mp3'"),
      save_to_file: z
        .string()
        .optional()
        .describe("Đường dẫn file trên máy cục bộ để tự động tải và lưu file âm thanh sau khi tạo xong (ví dụ: 'E:/audio/output.mp3' hoặc './speech.wav')"),
      async: z
        .boolean()
        .optional()
        .default(false)
        .describe("Nếu là true, tạo tác vụ nền và trả về Job ID ngay lập tức (phù hợp với văn bản rất dài)"),
      api_key: z
        .string()
        .optional()
        .describe("BVoiz API Key bắt đầu bằng 'bv_live_...'. Nếu đã cài biến môi trường BVOIZ_API_KEY thì không cần truyền."),
    },
    async ({ text, speaker_id, language, locale, speed, pitch, volume, audio_type, save_to_file, async: isAsync, api_key }) => {
      try {
        const result = await client.synthesize(
          {
            input_text: text,
            speaker_id,
            language,
            locale,
            speed,
            pitch,
            volume,
            audio_type,
            async: isAsync,
          },
          { apiKey: api_key }
        );

        let localSavedPath: string | undefined;
        if (save_to_file && result.audio_url) {
          try {
            localSavedPath = await client.downloadAudioFile(result.r2_url || result.audio_url, save_to_file);
          } catch (dlErr: any) {
            localSavedPath = `Không thể tự động lưu: ${dlErr.message}`;
          }
        }

        const effectiveLang = result.language || language || "vi";
        const effectiveLocale = result.locale || locale || (effectiveLang === "en" ? "en-US" : "vi-VN");

        const responseObj = {
          success: true,
          request_id: result.request_id,
          speaker_name: result.speaker_name,
          language: effectiveLang,
          locale: effectiveLocale,
          audio_url: result.audio_url,
          r2_url: result.r2_url || null,
          char_count: result.char_count,
          duration_sec: result.duration_sec || null,
          file_size_bytes: result.file_size || null,
          expires_at: result.expires_at || null,
          local_file_path: localSavedPath || null,
          is_async: result.is_async || false,
        };

        const summaryText = [
          `Đã chuyển văn bản sang giọng nói thành công!`,
          `- Người đọc: ${result.speaker_name || speaker_id || "Mặc định"}`,
          `- Ngôn ngữ: ${effectiveLang} (${effectiveLocale})`,
          `- Số ký tự: ${result.char_count}`,
          result.duration_sec ? `- Thời lượng: ~${result.duration_sec}s` : null,
          `- Link âm thanh: ${result.r2_url || result.audio_url}`,
          localSavedPath ? `- File đã lưu tại: ${localSavedPath}` : null,
        ]
          .filter(Boolean)
          .join("\n");

        return {
          content: [
            {
              type: "text",
              text: `${summaryText}\n\n\`\`\`json\n${JSON.stringify(responseObj, null, 2)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi khi sinh giọng nói BVoiz: ${err.message}\n\nGợi ý: Nếu chưa có API Key, bạn có thể lấy tại https://bvoiz.com/account hoặc dùng thử công cụ miễn phí bvoiz_demo_synthesize (tối đa 300 ký tự).`,
            },
          ],
        };
      }
    }
  );

  // 2. Demo Synthesize (Free, no credits needed, max 300 chars)
  server.tool(
    "bvoiz_demo_synthesize",
    "Thử nghiệm giọng đọc BVoiz AI hoàn toàn MIỄN PHÍ không cần tài khoản hay credits (tối đa 300 ký tự). Hỗ trợ tiếng Việt ('vi') và tiếng Anh ('en'). Rất phù hợp để kiểm tra mẫu giọng trước khi chuyển đổi số lượng lớn.",
    {
      text: z.string().max(300).describe("Văn bản thử nghiệm (tối đa 300 ký tự)"),
      speaker_id: z
        .string()
        .optional()
        .describe("Mã giọng đọc (ví dụ: 'bvoiz_nam_mb_muu_luoc', 'bvoiz_nu_mn_ngan_nguyen_sang_trong', 'bvoiz_en_guy')"),
      language: z
        .enum(["vi", "en"])
        .optional()
        .default("vi")
        .describe("Ngôn ngữ thử nghiệm: 'vi' (tiếng Việt, mặc định) hoặc 'en' (tiếng Anh)"),
      locale: z
        .enum(["vi-VN", "en-US"])
        .optional()
        .describe("Mã locale: 'vi-VN' hoặc 'en-US'"),
      speed: z.number().min(0.5).max(2.0).optional().default(1.0).describe("Tốc độ đọc (0.5 - 2.0)"),
      pitch: z.number().min(0.5).max(1.5).optional().default(1.0).describe("Cao độ giọng đọc (0.5 - 1.5)"),
      volume: z.number().min(0).max(100).optional().default(100).describe("Âm lượng (0 - 100)"),
      audio_type: z.enum(["mp3", "wav"]).optional().default("mp3").describe("Định dạng âm thanh ('mp3' hoặc 'wav')"),
      save_to_file: z.string().optional().describe("Đường dẫn file trên máy cục bộ để lưu âm thanh thử nghiệm"),
    },
    async ({ text, speaker_id, language, locale, speed, pitch, volume, audio_type, save_to_file }) => {
      try {
        const result = await client.synthesize({
          input_text: text,
          speaker_id,
          language,
          locale,
          speed,
          pitch,
          volume,
          audio_type,
          is_demo: true,
        });

        let localSavedPath: string | undefined;
        if (save_to_file && result.audio_url) {
          try {
            localSavedPath = await client.downloadAudioFile(result.r2_url || result.audio_url, save_to_file);
          } catch (dlErr: any) {
            localSavedPath = `Không thể tự động lưu: ${dlErr.message}`;
          }
        }

        const effectiveLang = result.language || language || "vi";
        const effectiveLocale = result.locale || locale || (effectiveLang === "en" ? "en-US" : "vi-VN");

        return {
          content: [
            {
              type: "text",
              text: `Thử giọng BVoiz demo thành công!\n- Giọng đọc: ${result.speaker_name || speaker_id}\n- Ngôn ngữ: ${effectiveLang} (${effectiveLocale})\n- Audio URL: ${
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
              text: `Lỗi thử giọng BVoiz Demo: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 3. Get Job Status (for async or background jobs)
  server.tool(
    "bvoiz_get_job_status",
    "Kiểm tra trạng thái tiến trình tạo âm thanh nền (Job Status) bằng Job ID hoặc Request ID.",
    {
      job_id: z.string().describe("Mã Job ID hoặc Request ID cần kiểm tra"),
      wait_until_complete: z
        .boolean()
        .optional()
        .default(false)
        .describe("Nếu là true, công cụ sẽ tự động đợi và poll trạng thái cho đến khi hoàn thành xong rồi mới trả về URL"),
      api_key: z.string().optional().describe("BVoiz API Key nếu cần xác thực"),
    },
    async ({ job_id, wait_until_complete, api_key }) => {
      try {
        if (wait_until_complete) {
          const result = await client.pollJobCompletion(job_id, api_key);
          return {
            content: [
              {
                type: "text",
                text: `Tác vụ ${job_id} đã hoàn tất!\n- Link âm thanh: ${
                  result.r2_url || result.audio_url
                }\n\n\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\``,
              },
            ],
          };
        }

        const status = await client.getJobStatus(job_id, api_key);
        return {
          content: [
            {
              type: "text",
              text: `Trạng thái Job ${job_id}:\n\`\`\`json\n${JSON.stringify(status, null, 2)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không thể kiểm tra Job ${job_id}: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 4. Download Audio
  server.tool(
    "bvoiz_download_audio",
    "Tải file âm thanh đã sinh từ BVoiz (thông qua URL hoặc ID) về lưu trực tiếp vào ổ đĩa máy cục bộ.",
    {
      audio_url_or_id: z
        .string()
        .describe("URL âm thanh BVoiz (R2 URL, Storage URL) hoặc ID bản ghi chuyển đổi"),
      save_path: z
        .string()
        .describe("Đường dẫn lưu file trên máy cục bộ (ví dụ: 'E:/audio/podcast_ep1.mp3' hoặc './output.wav')"),
    },
    async ({ audio_url_or_id, save_path }) => {
      try {
        const savedPath = await client.downloadAudioFile(audio_url_or_id, save_path);
        return {
          content: [
            {
              type: "text",
              text: `Đã tải âm thanh về máy thành công!\n- Nguồn: ${audio_url_or_id}\n- File lưu tại: ${savedPath}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi tải file âm thanh: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
