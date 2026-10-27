# BVoiz MCP Server 🎙️

> **Model Context Protocol (MCP)** server chính thức cho nền tảng âm thanh AI **BVoiz** ([https://bvoiz.com](https://bvoiz.com)).  
> Giúp các AI Agent như **Claude (Desktop & Code)**, **OpenAI Codex / ChatGPT**, **Google Antigravity**, **Cursor**, **Windsurf** dễ dàng tích hợp khả năng sinh giọng đọc tiếng Việt truyền cảm số một (Text-to-Speech), nhân bản giọng nói (Voice Cloning) và tự động hóa xử lý âm thanh vào các quy trình phần mềm.

---

## 🌟 Tính năng nổi bật

- 🗣️ **Chuyển văn bản thành giọng nói (TTS)**: Giọng đọc AI tiếng Việt tự nhiên, truyền cảm, ngữ điệu chuẩn xác với hơn 36+ giọng đọc đa vùng miền (Bắc, Trung, Nam).
- 💾 **Tự động lưu file âm thanh về máy cục bộ**: Hỗ trợ tham số `save_to_file` giúp AI Agent lưu trực tiếp file `.mp3` / `.wav` vào ổ đĩa để phục vụ pipeline dựng video, làm podcast, hoặc tích hợp bot.
- ⚡ **Thử giọng miễn phí không cần API Key (`bvoiz_demo_synthesize`)**: Test nhanh bất kỳ giọng đọc nào (tối đa 300 ký tự) hoàn toàn miễn phí.
- 🧬 **Nhân bản giọng nói (Voice Cloning)**: Tạo giọng đọc riêng biệt từ file mẫu âm thanh 5–15 giây ngay trên máy tính của bạn.
- 🔍 **Tìm kiếm giọng đọc thông minh**: Tìm kiếm giọng theo ngữ cảnh (review phim, tin tức, tài liệu, podcast, quảng cáo TVC, tâm sự, tổng đài).
- 📊 **Quản lý tài khoản & Hàng đợi**: Kiểm tra số dư credits, trạng thái xử lý audio nền (async jobs), lịch sử chuyển đổi và bảng giá gói cước.
- 🧩 **Tích hợp sẵn MCP Prompts & Resources**: Tối ưu hóa kịch bản đọc tiếng Việt tự nhiên (`bvoiz_script_polisher`), tư vấn giọng đọc phù hợp (`bvoiz_recommend_voice`).

---

## 🚀 Cài đặt nhanh

### 1. Yêu cầu hệ thống
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0

### 2. Chuẩn bị dự án

Dự án đã được build sẵn tại `E:\Git\bvoiz-mcp`. Nếu bạn muốn build lại:

```bash
cd E:\Git\bvoiz-mcp
npm install
npm run build
```

File thực thi nằm tại: `E:\Git\bvoiz-mcp\dist\index.js`.

### 3. Lấy API Key BVoiz
1. Truy cập [https://bvoiz.com/account](https://bvoiz.com/account)
2. Tại mục **Tích hợp API**, bấm **Tạo API Key** (Key có dạng `bv_live_...`).
3. *(Lưu ý: Bạn vẫn có thể sử dụng công cụ `bvoiz_demo_synthesize` và `bvoiz_list_voices` mà không bắt buộc phải có API key)*.

---

## ⚙️ Hướng dẫn tích hợp vào các AI Agent

### 1. Claude Desktop

Thêm cấu hình vào file cấu hình Claude Desktop:
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "bvoiz": {
      "command": "node",
      "args": ["E:\\Git\\bvoiz-mcp\\dist\\index.js"],
      "env": {
        "BVOIZ_API_KEY": "bv_live_your_actual_api_key_here",
        "BVOIZ_BASE_URL": "https://bvoiz.com"
      }
    }
  }
}
```

---

### 2. Cursor AI Editor

Thêm vào file cấu hình MCP của Cursor:
- Trong project workspace: `.cursor/mcp.json`
- Hoặc mở **Cursor Settings** -> **Features** -> **MCP Servers** -> **Add New MCP Server**:
  - **Name**: `bvoiz`
  - **Type**: `command`
  - **Command**: `node E:\Git\bvoiz-mcp\dist\index.js`

```json
{
  "mcpServers": {
    "bvoiz": {
      "command": "node",
      "args": ["E:\\Git\\bvoiz-mcp\\dist\\index.js"],
      "env": {
        "BVOIZ_API_KEY": "bv_live_your_actual_api_key_here",
        "BVOIZ_BASE_URL": "https://bvoiz.com"
      }
    }
  }
}
```

---

### 3. Google Antigravity

Trong cấu hình MCP server của Antigravity (`~/.gemini/antigravity/mcp/` hoặc cài đặt Antigravity):

```json
{
  "mcpServers": {
    "bvoiz": {
      "command": "node",
      "args": ["E:\\Git\\bvoiz-mcp\\dist\\index.js"],
      "env": {
        "BVOIZ_API_KEY": "bv_live_your_actual_api_key_here",
        "BVOIZ_BASE_URL": "https://bvoiz.com"
      }
    }
  }
}
```

---

### 4. Claude Code (CLI)

Chạy lệnh thêm MCP trực tiếp qua CLI:

```bash
claude mcp add bvoiz node E:\Git\bvoiz-mcp\dist\index.js -e BVOIZ_API_KEY=bv_live_your_api_key
```

---

### 5. Windsurf / Codeium

Thêm vào `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "bvoiz": {
      "command": "node",
      "args": ["E:\\Git\\bvoiz-mcp\\dist\\index.js"],
      "env": {
        "BVOIZ_API_KEY": "bv_live_your_actual_api_key_here",
        "BVOIZ_BASE_URL": "https://bvoiz.com"
      }
    }
  }
}
```

---

## 🛠️ Danh mục công cụ (Tools)

| Công cụ | Mô tả | Tham số chính |
| :--- | :--- | :--- |
| `bvoiz_synthesize_speech` | Chuyển văn bản thành giọng đọc AI tự nhiên (Text-to-Speech) | `text` (bắt buộc), `speaker_id`, `speed` (0.5-2.0), `pitch` (0.5-1.5), `volume` (0-100), `audio_type` ('mp3'/'wav'), `save_to_file` (tự động lưu vào đường dẫn máy tính) |
| `bvoiz_demo_synthesize` | Thử giọng **Miễn phí** (tối đa 300 ký tự, không tốn credits) | `text`, `speaker_id`, `speed`, `pitch`, `save_to_file` |
| `bvoiz_list_voices` | Liệt kê danh sách các giọng đọc AI với nhiều bộ lọc | `language` ('vi'/'en'), `gender` ('Nam'/'Nữ'/'All'), `region` ('Miền Bắc'/'Miền Trung'/'Miền Nam'), `provider` ('bvoiz'/'edge'), `popular_only` |
| `bvoiz_search_voices` | Tìm kiếm giọng theo từ khóa phong cách, cảm xúc, thể loại | `query` (ví dụ: 'quảng cáo', 'sách nói', 'tin tức', 'hào sảng'), `limit` |
| `bvoiz_get_voice_details` | Xem chi tiết thông tin và nghe mẫu thử một giọng đọc | `voice_id` (ví dụ: `bvoiz_nam_mb_muu_luoc`) |
| `bvoiz_download_audio` | Tải file âm thanh đã sinh từ BVoiz về ổ đĩa cục bộ | `audio_url_or_id`, `save_path` |
| `bvoiz_get_job_status` | Kiểm tra tiến trình tạo âm thanh nền cho văn bản dài | `job_id`, `wait_until_complete` (tự động chờ đến khi xong) |
| `bvoiz_clone_voice` | Nhân bản giọng nói mới từ file âm thanh mẫu (5-15s) | `name`, `audio_file_path`, `gender`, `ref_text` |
| `bvoiz_list_cloned_voices` | Lấy danh sách các giọng nhân bản của người dùng | `api_key` |
| `bvoiz_test_cloned_voice` | Đọc thử một câu bằng giọng nhân bản tùy chỉnh | `clone_id`, `text`, `save_to_file` |
| `bvoiz_delete_cloned_voice` | Xóa một giọng nhân bản | `clone_id` |
| `bvoiz_get_account` | Xem số dư credits hiện tại, email, gói tài khoản | `api_key` |
| `bvoiz_get_history` | Xem lịch sử các lần chuyển đổi âm thanh gần nhất | `limit` (mặc định 10) |
| `bvoiz_get_pricing_plans` | Xem bảng giá các gói cước và hướng dẫn nạp credits VietQR | *(không có)* |

---

## 📚 MCP Resources & Prompts

### Resources
- `bvoiz://voices`: Danh mục dữ liệu JSON toàn bộ giọng đọc đang có trên hệ thống BVoiz.
- `bvoiz://account`: Dữ liệu số dư credits và tài khoản BVoiz hiện tại.
- `bvoiz://pricing`: Bảng giá và hạn mức các gói cước dịch vụ.

### Prompts
- `bvoiz_script_polisher`: Hướng dẫn AI biên tập lại văn bản thô (thêm dấu ngắt nghỉ, phiên âm số, từ viết tắt) để đưa vào giọng đọc BVoiz đạt độ mượt mà cao nhất.
- `bvoiz_recommend_voice`: AI tự động phân tích mục đích video/kịch bản và gợi ý các giọng đọc tối ưu kèm thông số tốc độ/cao độ.

---

## 💡 Ví dụ câu lệnh Prompt bạn có thể nói với AI Agent

Khi đã kết nối BVoiz MCP, bạn có thể ra lệnh tự nhiên cho Claude, Cursor hoặc Antigravity:

### Ví dụ 1: Tạo giọng đọc thuyết minh và lưu file
> *"Hãy đọc đoạn văn sau bằng giọng nữ miền Nam truyền cảm của BVoiz và lưu file vào `E:/my_video/intro.mp3`: 'Chào mừng các bạn đã quay trở lại với kênh Khoa Học Diệu Kỳ. Hôm nay chúng ta sẽ cùng khám phá những bí ẩn sâu thẳm dưới đáy đại dương.' "*

### Ví dụ 2: Tìm kiếm và thử giọng miễn phí
> *"Tìm cho tôi giọng nam miền Bắc phong cách hào sảng, uy nghiêm để làm video lịch sử, sau đó đọc thử cho tôi câu chào bằng công cụ demo."*

### Ví dụ 3: Kiểm tra tài khoản và số dư
> *"Kiểm tra xem tài khoản BVoiz của tôi còn bao nhiêu credits?"*

### Ví dụ 4: Nhân bản giọng nói từ file mẫu
> *"Tôi có file thu âm mẫu ở `E:/recordings/my_sample.wav`. Hãy dùng BVoiz nhân bản giọng nói với tên 'Giọng Đọc Cá Nhân' cho tôi."*

---

## 🧪 Chạy thử nghiệm bằng Code độc lập

Bạn có thể chạy thử script mẫu trong thư mục `examples`:

```bash
node examples/sample_synthesize.js
```

---

## 📄 Bản quyền & Hỗ trợ

- Nền tảng BVoiz: [https://bvoiz.com](https://bvoiz.com)
- Tài liệu API: [https://help.bvoiz.com](https://help.bvoiz.com)
- Hỗ trợ Telegram: [https://t.me/BvoizCom](https://t.me/BvoizCom)
- Giấy phép: MIT License
