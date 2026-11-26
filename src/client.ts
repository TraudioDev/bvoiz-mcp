import fs from "node:fs";
import path from "node:path";
import {
  VoiceItem,
  VoicesResponse,
  TTSRequestPayload,
  TTSResult,
  ApiResponse,
  ClonedVoice,
  UserAccount,
  PricingPlan,
} from "./types.js";

export interface BVoizClientOptions {
  apiKey?: string;
  baseUrl?: string;
}

export class BVoizClient {
  private apiKey?: string;
  private baseUrl: string;

  constructor(options: BVoizClientOptions = {}) {
    this.apiKey = options.apiKey || process.env.BVOIZ_API_KEY;
    this.baseUrl = (options.baseUrl || process.env.BVOIZ_BASE_URL || "https://bvoiz.com").replace(/\/+$/, "");
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getApiKey(): string | undefined {
    return this.apiKey;
  }

  private getAuthHeaders(overrideApiKey?: string): Record<string, string> {
    const key = overrideApiKey || this.apiKey;
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (key) {
      headers["Authorization"] = `Bearer ${key}`;
    }
    return headers;
  }

  private normalizeUrl(url: string): string {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    const cleanUrl = url.startsWith("/") ? url : `/${url}`;
    return `${this.baseUrl}${cleanUrl}`;
  }

  /**
   * List all available voices from BVoiz (optional language filter: 'vi', 'en', or 'all')
   */
  async getVoices(language?: string): Promise<VoiceItem[]> {
    const url = language && language !== "all"
      ? `${this.baseUrl}/api/tts/voices?language=${encodeURIComponent(language)}`
      : `${this.baseUrl}/api/tts/voices`;
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch voices: HTTP ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as VoicesResponse;
    if (Array.isArray(data.voices)) {
      return data.voices;
    }
    return [];
  }

  /**
   * Synthesize text to speech
   */
  async synthesize(
    payload: TTSRequestPayload,
    options: { apiKey?: string; pollTimeoutMs?: number } = {}
  ): Promise<TTSResult> {
    const apiKey = options.apiKey || this.apiKey;
    const pollTimeoutMs = options.pollTimeoutMs || 300000; // 5 minutes default timeout

    const isDemo = Boolean(payload.is_demo);
    const endpoint = isDemo ? `${this.baseUrl}/api/tts/demo` : `${this.baseUrl}/api/tts`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...this.getAuthHeaders(apiKey),
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        input_text: payload.input_text,
        speaker_id: payload.speaker_id,
        speed: payload.speed ?? 1.0,
        pitch: payload.pitch ?? 1.0,
        volume: payload.volume ?? 100,
        audio_type: payload.audio_type || "mp3",
        language: payload.language,
        locale: payload.locale,
        steps: payload.steps,
        async: payload.async ?? false,
      }),
    });

    // Handle 202 Accepted (asynchronous processing / queue)
    if (res.status === 202) {
      const jobData = (await res.json()) as { success?: boolean; job_id?: string; id?: string };
      const jobId = jobData.job_id || jobData.id;
      if (!jobId) {
        throw new Error("Received async 202 response but missing job ID");
      }

      // If user requested async=true explicitly, return preliminary job info
      if (payload.async) {
        return {
          request_id: jobId,
          audio_url: "",
          speaker_name: payload.speaker_id || "BVoiz Voice",
          char_count: payload.input_text.length,
          status: "processing",
          is_async: true,
          progress: 0,
          progress_text: "Đang xếp hàng xử lý trong hàng đợi...",
          language: payload.language,
          locale: payload.locale,
        };
      }

      // Otherwise poll until job completion
      return await this.pollJobCompletion(jobId, apiKey, pollTimeoutMs);
    }

    if (!res.ok) {
      let errMsg = `Synthesis failed: HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        errMsg = errJson.error_message || errJson.error || errJson.message || errMsg;
      } catch {}
      throw new Error(errMsg);
    }

    const data = (await res.json()) as ApiResponse<TTSResult>;
    const result = data.result || (data as unknown as TTSResult);

    if (!result || !result.audio_url) {
      throw new Error(data.error_message || "Synthesis succeeded but no audio URL was returned");
    }

    // Ensure audio_url is an absolute URL
    if (result.audio_url && !result.audio_url.startsWith("http")) {
      result.audio_url = this.normalizeUrl(result.audio_url);
    }

    return result;
  }

  /**
   * Poll an async job until done or failed
   */
  async pollJobCompletion(jobId: string, apiKey?: string, timeoutMs: number = 300000): Promise<TTSResult> {
    const startTime = Date.now();
    const intervalMs = 1500;

    while (Date.now() - startTime < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));

      // Try /api/jobs/:id first, then /api/tts/jobs/:id
      const jobUrl = `${this.baseUrl}/api/jobs/${encodeURIComponent(jobId)}`;
      const jobRes = await fetch(jobUrl, {
        headers: this.getAuthHeaders(apiKey),
      });

      if (jobRes.ok) {
        const job = (await jobRes.json()) as { state?: string; status?: string; error?: string; progress?: number };
        const state = (job.state || job.status || "").toLowerCase();

        if (state === "failed") {
          throw new Error(job.error || `Synthesis job ${jobId} failed.`);
        }

        if (state === "done" || state === "completed") {
          // Download the job result
          const downloadUrl = `${this.baseUrl}/api/jobs/${encodeURIComponent(jobId)}?download=1`;
          const downloadRes = await fetch(downloadUrl, {
            headers: this.getAuthHeaders(apiKey),
          });

          if (!downloadRes.ok) {
            throw new Error(`Failed to retrieve finished job audio: HTTP ${downloadRes.status}`);
          }

          const downloadData = (await downloadRes.json()) as ApiResponse<TTSResult>;
          const result = downloadData.result || (downloadData as unknown as TTSResult);

          if (result && result.audio_url && !result.audio_url.startsWith("http")) {
            result.audio_url = this.normalizeUrl(result.audio_url);
          }
          return result;
        }
      } else if (jobRes.status === 404) {
        // Fallback to /api/tts/jobs/:id
        const ttsJobUrl = `${this.baseUrl}/api/tts/jobs/${encodeURIComponent(jobId)}`;
        const ttsJobRes = await fetch(ttsJobUrl, {
          headers: this.getAuthHeaders(apiKey),
        });
        if (ttsJobRes.ok) {
          const ttsJobData = (await ttsJobRes.json()) as ApiResponse<TTSResult>;
          const res = ttsJobData.result || (ttsJobData as unknown as TTSResult);
          if (res?.status === "completed") {
            if (res.audio_url && !res.audio_url.startsWith("http")) {
              res.audio_url = this.normalizeUrl(res.audio_url);
            }
            return res;
          }
          if (res?.status === "failed") {
            throw new Error(res.error || `TTS Job ${jobId} failed`);
          }
        }
      }
    }

    throw new Error(`Timed out waiting for synthesis job ${jobId} after ${Math.round(timeoutMs / 1000)}s`);
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string, apiKey?: string): Promise<any> {
    const jobUrl = `${this.baseUrl}/api/jobs/${encodeURIComponent(jobId)}`;
    const res = await fetch(jobUrl, {
      headers: this.getAuthHeaders(apiKey),
    });

    if (res.ok) {
      return await res.json();
    }

    const fallbackUrl = `${this.baseUrl}/api/tts/jobs/${encodeURIComponent(jobId)}`;
    const fallbackRes = await fetch(fallbackUrl, {
      headers: this.getAuthHeaders(apiKey),
    });
    if (fallbackRes.ok) {
      return await fallbackRes.json();
    }

    throw new Error(`Job ${jobId} not found (HTTP ${res.status})`);
  }

  /**
   * Get synthesis history
   */
  async getHistory(limit: number = 20, apiKey?: string): Promise<any> {
    const url = `${this.baseUrl}/api/tts/history?limit=${limit}`;
    const res = await fetch(url, {
      headers: this.getAuthHeaders(apiKey),
    });

    if (!res.ok) {
      throw new Error(`Failed to load history: HTTP ${res.status}`);
    }

    return await res.json();
  }

  /**
   * Get user account information & balance
   */
  async getAccount(apiKey?: string): Promise<UserAccount> {
    const url = `${this.baseUrl}/api/auth/me`;
    const res = await fetch(url, {
      headers: this.getAuthHeaders(apiKey),
    });

    if (!res.ok) {
      throw new Error(
        `Failed to fetch account info: HTTP ${res.status} (${res.statusText}). Check your BVOIZ_API_KEY.`
      );
    }

    const data = (await res.json()) as { status: number; result?: { user: UserAccount }; user?: UserAccount };
    const user = data.result?.user || data.user;
    if (!user) {
      throw new Error("Unable to parse user object from /api/auth/me response");
    }
    return user;
  }

  /**
   * Get pricing plans
   */
  async getPricingPlans(): Promise<PricingPlan[]> {
    const url = `${this.baseUrl}/api/payment/plans`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch pricing plans: HTTP ${res.status}`);
    }

    const data = (await res.json()) as { status: number; result: { plans: PricingPlan[] } };
    return data.result?.plans || [];
  }

  /**
   * List cloned voices for user
   */
  async listClonedVoices(apiKey?: string): Promise<ClonedVoice[]> {
    const url = `${this.baseUrl}/api/clone/voices`;
    const res = await fetch(url, {
      headers: this.getAuthHeaders(apiKey),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch cloned voices: HTTP ${res.status}`);
    }

    const data = (await res.json()) as { status: number; result: ClonedVoice[] };
    return data.result || [];
  }

  /**
   * Create voice clone from local audio file
   */
  async createCloneVoice(
    params: {
      name: string;
      gender?: "Nam" | "Nữ";
      audioFilePath: string;
      refText?: string;
      referenceLanguage?: "auto" | "vi" | "en" | string;
      language?: string;
      locale?: string;
    },
    apiKey?: string
  ): Promise<ClonedVoice> {
    const absPath = path.resolve(params.audioFilePath);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Audio file not found at path: ${absPath}`);
    }

    const fileBuffer = await fs.promises.readFile(absPath);
    const fileName = path.basename(absPath);
    const ext = path.extname(fileName).toLowerCase();

    let mimeType = "audio/wav";
    if (ext === ".mp3") mimeType = "audio/mpeg";
    else if (ext === ".ogg") mimeType = "audio/ogg";
    else if (ext === ".m4a") mimeType = "audio/mp4";
    else if (ext === ".flac") mimeType = "audio/flac";
    else if (ext === ".webm") mimeType = "audio/webm";

    const file = new File([fileBuffer], fileName, { type: mimeType });

    const formData = new FormData();
    formData.append("name", params.name);
    formData.append("gender", params.gender || "Nam");
    if (params.refText) {
      formData.append("ref_text", params.refText);
    }
    if (params.referenceLanguage) {
      formData.append("reference_language", params.referenceLanguage);
    }
    if (params.language) {
      formData.append("language", params.language);
    }
    if (params.locale) {
      formData.append("locale", params.locale);
    }
    formData.append("audio_file", file);

    const headers: Record<string, string> = {};
    const key = apiKey || this.apiKey;
    if (key) {
      headers["Authorization"] = `Bearer ${key}`;
    }

    const url = `${this.baseUrl}/api/clone`;
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      let errMsg = `Clone creation failed: HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        errMsg = errJson.error || errJson.error_message || errMsg;
      } catch {}
      throw new Error(errMsg);
    }

    const data = (await res.json()) as { status: number; result: ClonedVoice };
    return data.result;
  }

  /**
   * Test a cloned voice
   */
  async testCloneVoice(
    cloneId: string,
    text: string,
    options: { language?: string; locale?: string; apiKey?: string } | string = {}
  ): Promise<TTSResult> {
    const apiKey = typeof options === "string" ? options : options.apiKey;
    const language = typeof options === "object" ? options.language : undefined;
    const locale = typeof options === "object" ? options.locale : undefined;

    const url = `${this.baseUrl}/api/clone/test`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.getAuthHeaders(apiKey),
      },
      body: JSON.stringify({
        clone_id: cloneId,
        text,
        language,
        locale,
      }),
    });

    if (!res.ok) {
      let errMsg = `Test clone failed: HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        errMsg = errJson.error || errJson.error_message || errMsg;
      } catch {}
      throw new Error(errMsg);
    }

    const data = (await res.json()) as ApiResponse<TTSResult>;
    const result = data.result || (data as unknown as TTSResult);
    if (result?.audio_url && !result.audio_url.startsWith("http")) {
      result.audio_url = this.normalizeUrl(result.audio_url);
    }
    return result;
  }

  /**
   * Delete a cloned voice
   */
  async deleteCloneVoice(cloneId: string, apiKey?: string): Promise<boolean> {
    const url = `${this.baseUrl}/api/clone/voices/${encodeURIComponent(cloneId)}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: this.getAuthHeaders(apiKey),
    });

    if (!res.ok) {
      let errMsg = `Delete clone failed: HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        errMsg = errJson.error || errJson.error_message || errMsg;
      } catch {}
      throw new Error(errMsg);
    }

    return true;
  }

  /**
   * Download audio file from BVoiz to local disk
   */
  async downloadAudioFile(audioUrlOrId: string, destinationPath: string): Promise<string> {
    let downloadUrl: string;

    if (audioUrlOrId.startsWith("http://") || audioUrlOrId.startsWith("https://")) {
      downloadUrl = audioUrlOrId;
    } else if (audioUrlOrId.startsWith("/")) {
      downloadUrl = `${this.baseUrl}${audioUrlOrId}`;
    } else {
      // It's a generation ID
      downloadUrl = `${this.baseUrl}/api/tts/download/${encodeURIComponent(audioUrlOrId)}`;
    }

    const res = await fetch(downloadUrl);
    if (!res.ok) {
      throw new Error(`Failed to download audio from ${downloadUrl}: HTTP ${res.status} ${res.statusText}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const absPath = path.resolve(destinationPath);
    await fs.promises.mkdir(path.dirname(absPath), { recursive: true });
    await fs.promises.writeFile(absPath, buffer);

    return absPath;
  }
}
