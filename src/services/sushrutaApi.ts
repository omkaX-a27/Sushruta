// Reusable API service layer matching backend/app/schemas/companion.py
// and backend/docs/FRONTEND_CONTRACT.md. No secrets are stored in frontend code.

export type SafetyRiskLevel = 'none' | 'caution' | 'high_risk';

export type ModuleStatus = 'ready' | 'stub' | 'unconfigured';

export interface ModuleReadiness {
  name: string;
  status: ModuleStatus;
  provider: string;
  detail: string;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  modules: Record<string, ModuleReadiness>;
}

export interface SafetyAssessment {
  risk_level: SafetyRiskLevel;
  requires_escalation: boolean;
  flags: string[];
  guidance_override?: string | null;
  disclaimer?: string | null;
}

export type ResourceCategory =
  | 'crisis_helpline'
  | 'emergency_services'
  | 'mental_health_care'
  | 'primary_medical_care';

export interface SupportResource {
  id: string;
  title: string;
  category: ResourceCategory;
  region_code: string;
  contact: string;
  availability: string;
  description: string;
  tags: string[];
}

export interface CompanionChatRequest {
  session_id?: string | null;
  message: string;
  preferred_language?: string;
  region_code?: string | null;
  allow_persistent_memory?: boolean;
}

export interface CompanionChatResponse {
  session_id: string;
  reply: string;
  detected_language: string;
  emotional_signals: string[];
  safety: SafetyAssessment;
  support_resources: SupportResource[];
  memory_persisted: boolean;
  model_backend: string;
}

export interface AudioTranscribeResponse {
  transcript: string;
  detected_language: string;
  language_probability?: number | null;
  duration_seconds?: number | null;
  processing_duration_ms: number;
  provider: string;
  fallback_used: boolean;
  status: 'transcribed' | 'stub';
}

export interface SpeechSynthesizeRequest {
  text: string;
  language?: string;
  voice_id?: string | null;
}

export interface SpeechSynthesizeResponse {
  audio_base64?: string | null;
  mime_type: string;
  voice_id: string;
  provider: string;
  status: 'synthesized' | 'stub';
}

export type ConcernCategory =
  | 'general_wellbeing'
  | 'emotional_distress'
  | 'sleep_and_stress'
  | 'crisis_support'
  | 'medical_triage_guidance';

export interface HealthcareDiscoveryRequest {
  concern_category?: ConcernCategory;
  region_code?: string | null;
  language?: string;
}

export interface HealthcareDiscoveryResponse {
  region_code: string;
  guidance_note: string;
  resources: SupportResource[];
}

interface ApiSuccessEnvelope<T> {
  success: true;
  request_id: string;
  timestamp: string;
  data: T;
}

interface ApiErrorEnvelope {
  success: false;
  request_id?: string;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, unknown>;
  };
}

export class SushrutaApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId?: string;

  constructor(
    message: string,
    options: {
      status: number;
      code: string;
      details?: Record<string, unknown>;
      requestId?: string;
    }
  ) {
    super(message);
    this.name = 'SushrutaApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? {};
    this.requestId = options.requestId;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_SUSHRUTA_API_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  // Empty base uses same-origin relative /api/v1/* routes (no hardcoded localhost).
  return '';
}

function buildUrl(path: string): string {
  const base = getApiBaseUrl();
  return `${base}${path}`;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new SushrutaApiError(
      'The Sushruta backend endpoint did not return a JSON response. Verify VITE_SUSHRUTA_API_URL or reverse-proxy routing for /api/v1.',
      {
        status: response.status,
        code: 'INVALID_BACKEND_RESPONSE',
      }
    );
  }

  const body = (await response.json()) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope;

  if (!response.ok || !body || body.success !== true) {
    const errBody = body as ApiErrorEnvelope;
    throw new SushrutaApiError(
      errBody?.error?.message || `Backend request failed (HTTP ${response.status}).`,
      {
        status: response.status,
        code: errBody?.error?.code || 'HTTP_ERROR',
        details: errBody?.error?.details ?? {},
        requestId: errBody?.request_id,
      }
    );
  }

  return body.data;
}

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  try {
    const response = await fetch(buildUrl(path), init);
    return await parseApiResponse<T>(response);
  } catch (err) {
    if (err instanceof SushrutaApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new SushrutaApiError(
      'Unable to connect to the Sushruta AI backend. Confirm the FastAPI server is running and VITE_SUSHRUTA_API_URL is configured.',
      {
        status: 0,
        code: 'BACKEND_UNREACHABLE',
      }
    );
  }
}

export async function fetchHealthStatus(
  signal?: AbortSignal
): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/v1/health', {
    method: 'GET',
    signal,
  });
}

export async function sendCompanionChat(
  payload: CompanionChatRequest,
  signal?: AbortSignal
): Promise<CompanionChatResponse> {
  return requestJson<CompanionChatResponse>('/api/v1/companion/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
}

export async function transcribeAudio(
  audioFile: Blob,
  filename: string,
  languageHint = 'auto',
  signal?: AbortSignal
): Promise<AudioTranscribeResponse> {
  const formData = new FormData();
  formData.append('file', audioFile, filename);
  formData.append('language_hint', languageHint);

  return requestJson<AudioTranscribeResponse>('/api/v1/companion/transcribe', {
    method: 'POST',
    body: formData,
    signal,
  });
}

export async function synthesizeSpeech(
  payload: SpeechSynthesizeRequest,
  signal?: AbortSignal
): Promise<SpeechSynthesizeResponse> {
  return requestJson<SpeechSynthesizeResponse>('/api/v1/companion/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
}

export async function discoverHealthcare(
  payload: HealthcareDiscoveryRequest,
  signal?: AbortSignal
): Promise<HealthcareDiscoveryResponse> {
  return requestJson<HealthcareDiscoveryResponse>(
    '/api/v1/companion/healthcare/discover',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    }
  );
}

export async function deleteCompanionSession(
  sessionId: string,
  signal?: AbortSignal
): Promise<{ session_id: string; status: string }> {
  return requestJson<{ session_id: string; status: string }>(
    `/api/v1/companion/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: 'DELETE',
      signal,
    }
  );
}
