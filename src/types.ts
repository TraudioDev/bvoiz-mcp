/**
 * Type definitions for BVoiz API and MCP server
 */

export interface VoiceItem {
  id: string;
  name: string;
  language: string;
  locale?: string;
  supported_languages?: string[];
  gender: string;
  region: string;
  category: string;
  description: string;
  avatar_url?: string;
  sample_audio_url?: string;
  provider: "bvoiz";
  is_popular?: boolean;
}

export interface VoicesResponse {
  status: number;
  languages?: { code: string; name: string }[];
  voices: VoiceItem[];
  error_message?: string;
}

export interface TTSRequestPayload {
  input_text: string;
  speaker_id?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  audio_type?: "mp3" | "wav";
  language?: string;
  locale?: string;
  supported_languages?: string[];
  steps?: number;
  is_demo?: boolean;
  async?: boolean;
}

export interface TTSResult {
  request_id: string;
  audio_url: string;
  r2_url?: string;
  speaker_name: string;
  provider?: string;
  char_count: number;
  duration_sec?: number;
  file_size?: number;
  expires_at?: string;
  status?: string;
  is_async?: boolean;
  progress?: number;
  progress_text?: string;
  error?: string;
  language?: string;
  locale?: string;
}

export interface ApiResponse<T> {
  status: number;
  result?: T;
  data?: T;
  error_message?: string;
  message?: string;
  job_id?: string;
  success?: boolean;
}

export interface ClonedVoice {
  id: string;
  user_id?: string;
  name: string;
  gender?: string;
  ref_text?: string;
  audio_url?: string;
  sample_audio_url?: string;
  created_at?: string;
  reference_language?: string;
  detected_language?: string;
  language?: string;
  locale?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  name?: string;
  role?: string;
  credits: number;
  status?: string;
  created_at?: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  is_popular?: boolean;
  price_monthly: number;
  price_quarterly?: number;
  price_yearly: number;
  credits_monthly: string;
  raw_credits: number;
  chars_per_request: string;
  clone_slots: string;
  concurrency: string;
  extra_features?: string[];
}
