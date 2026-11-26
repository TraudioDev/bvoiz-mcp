import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BVoizClient } from "../client.js";
import { VoiceItem } from "../types.js";

export function registerVoicesTools(server: McpServer, client: BVoizClient) {
  // 1. List Voices
  server.tool(
    "bvoiz_list_voices",
    "Lấy danh sách các giọng đọc AI của BVoiz với nhiều bộ lọc linh hoạt (ngôn ngữ 'vi'/'en', giới tính, vùng miền). Trả về rõ ràng supported_languages để AI agent chọn đúng giọng tương thích ngôn ngữ kịch bản.",
    {
      language: z
        .string()
        .optional()
        .describe("Lọc theo mã ngôn ngữ (ví dụ: 'vi' cho tiếng Việt, 'en' cho tiếng Anh, hoặc 'all')"),
      gender: z
        .enum(["Nam", "Nữ", "All"])
        .optional()
        .default("All")
        .describe("Lọc theo giới tính: 'Nam', 'Nữ', hoặc 'All'"),
      region: z
        .string()
        .optional()
        .describe("Lọc theo vùng miền: 'Miền Bắc', 'Miền Trung', 'Miền Nam', hoặc 'US/UK'"),
      provider: z
        .enum(["bvoiz", "all"])
        .optional()
        .default("all")
        .describe("Lọc theo hệ thống giọng đọc: 'bvoiz' hoặc 'all'"),
      popular_only: z
        .boolean()
        .optional()
        .default(false)
        .describe("Chỉ lấy các giọng đọc phổ biến được yêu thích nhất"),
    },
    async ({ language, gender, region, provider, popular_only }) => {
      try {
        let voices = await client.getVoices(language);

        if (language && language !== "all") {
          const l = language.toLowerCase();
          voices = voices.filter((v) => {
            if (v.supported_languages && v.supported_languages.some((sl) => sl.toLowerCase() === l)) {
              return true;
            }
            return (v.language || "").toLowerCase().includes(l);
          });
        }

        if (gender && gender !== "All") {
          voices = voices.filter((v) => v.gender === gender);
        }

        if (region) {
          voices = voices.filter((v) => (v.region || "").toLowerCase().includes(region.toLowerCase()));
        }

        if (provider && provider !== "all") {
          voices = voices.filter((v) => v.provider === provider);
        }

        if (popular_only) {
          voices = voices.filter((v) => Boolean(v.is_popular));
        }

        const formattedVoices = voices.map((v) => {
          const lang = v.language || "vi";
          const loc = v.locale || (lang === "en" ? "en-US" : "vi-VN");
          const supported = v.supported_languages && v.supported_languages.length > 0
            ? v.supported_languages
            : [lang];

          return {
            id: v.id,
            name: v.name,
            language: lang,
            locale: loc,
            supported_languages: supported,
            gender: v.gender,
            region: v.region,
            category: v.category,
            description: v.description,
            provider: "bvoiz",
            is_popular: v.is_popular || false,
            sample_audio: v.sample_audio_url || null,
          };
        });

        return {
          content: [
            {
              type: "text",
              text: `Tìm thấy ${formattedVoices.length} giọng đọc phù hợp:\n\n\`\`\`json\n${JSON.stringify(
                formattedVoices,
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
              text: `Lỗi khi lấy danh sách giọng đọc: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 2. Search Voices
  server.tool(
    "bvoiz_search_voices",
    "Tìm kiếm giọng đọc BVoiz theo từ khóa thông minh (ví dụ: 'tin tức', 'kể chuyện đêm khuya', 'quảng cáo', 'sách nói', 'trầm ấm', 'english', 'hào sảng'). Trả về danh sách giọng kèm supported_languages.",
    {
      query: z
        .string()
        .describe(
          "Từ khóa tìm kiếm (thể loại, phong cách, ngôn ngữ, mô tả giọng, ví dụ: 'review phim', 'english storytelling', 'truyền cảm')"
        ),
      language: z
        .string()
        .optional()
        .describe("Tùy chọn lọc theo ngôn ngữ ('vi' hoặc 'en')"),
      limit: z.number().optional().default(10).describe("Số lượng kết quả tối đa muốn trả về (mặc định 10)"),
    },
    async ({ query, language, limit }) => {
      try {
        let voices = await client.getVoices();
        if (language && language !== "all") {
          const l = language.toLowerCase();
          voices = voices.filter((v) => {
            if (v.supported_languages && v.supported_languages.some((sl) => sl.toLowerCase() === l)) {
              return true;
            }
            return (v.language || "").toLowerCase().includes(l);
          });
        }

        const q = query.toLowerCase().trim();

        const scored = voices
          .map((v) => {
            let score = 0;
            const name = (v.name || "").toLowerCase();
            const desc = (v.description || "").toLowerCase();
            const cat = (v.category || "").toLowerCase();
            const reg = (v.region || "").toLowerCase();
            const lang = (v.language || "").toLowerCase();

            if (name.includes(q)) score += 10;
            if (cat.includes(q)) score += 8;
            if (desc.includes(q)) score += 5;
            if (reg.includes(q)) score += 4;
            if (lang.includes(q)) score += 6;

            // Check individual words
            for (const word of q.split(/\s+/)) {
              if (word.length >= 2) {
                if (name.includes(word)) score += 3;
                if (cat.includes(word)) score += 2;
                if (desc.includes(word)) score += 1;
              }
            }

            return { voice: v, score };
          })
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
          .map((item) => {
            const v = item.voice;
            const lang = v.language || "vi";
            const loc = v.locale || (lang === "en" ? "en-US" : "vi-VN");
            const supported = v.supported_languages && v.supported_languages.length > 0
              ? v.supported_languages
              : [lang];

            return {
              id: v.id,
              name: v.name,
              language: lang,
              locale: loc,
              supported_languages: supported,
              gender: v.gender,
              region: v.region,
              category: v.category,
              description: v.description,
              provider: "bvoiz",
              sample_audio: v.sample_audio_url || null,
            };
          });

        return {
          content: [
            {
              type: "text",
              text: `Kết quả tìm kiếm cho "${query}" (${scored.length} giọng đọc):\n\n\`\`\`json\n${JSON.stringify(
                scored,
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
              text: `Lỗi khi tìm kiếm giọng đọc: ${err.message}`,
            },
          ],
        };
      }
    }
  );

  // 3. Get Voice Details
  server.tool(
    "bvoiz_get_voice_details",
    "Xem chi tiết thông tin và nghe thử một giọng đọc BVoiz theo ID cụ thể (bao gồm ngôn ngữ, locale và supported_languages).",
    {
      voice_id: z.string().describe("Mã giọng đọc (ví dụ: 'bvoiz_nam_mb_muu_luoc', 'bvoiz_en_guy')"),
    },
    async ({ voice_id }) => {
      try {
        const voices = await client.getVoices();
        const voice = voices.find((v) => v.id.toLowerCase() === voice_id.toLowerCase());

        if (!voice) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: `Không tìm thấy giọng đọc có mã "${voice_id}". Dùng bvoiz_list_voices để xem danh sách giọng hiện có.`,
              },
            ],
          };
        }

        const lang = voice.language || "vi";
        const loc = voice.locale || (lang === "en" ? "en-US" : "vi-VN");
        const supported = voice.supported_languages && voice.supported_languages.length > 0
          ? voice.supported_languages
          : [lang];

        const enrichedVoice = {
          ...voice,
          language: lang,
          locale: loc,
          supported_languages: supported,
        };

        return {
          content: [
            {
              type: "text",
              text: `Chi tiết giọng đọc ${voice.name}:\n\n\`\`\`json\n${JSON.stringify(enrichedVoice, null, 2)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Lỗi khi lấy thông tin giọng đọc: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
