# React Frontend Integration Contract

The React frontend communicates with the Sushruta AI backend over standard JSON/multipart REST requests. No secrets or model keys are stored in the frontend—configure only the public base URL via a `VITE_SUSHRUTA_API_URL` environment variable (for example, `http://localhost:8000`).

## Response Envelope

Every endpoint returns a consistent envelope:

```ts
export interface ApiResponse<T> {
  success: true;
  request_id: string;
  timestamp: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  request_id: string;
  error: {
    code: string;
    message: string;
    details: Record<string, unknown>;
  };
}
```

## TypeScript Interfaces

```ts
export type SafetyRiskLevel = "none" | "caution" | "high_risk";

export interface SafetyAssessment {
  risk_level: SafetyRiskLevel;
  requires_escalation: boolean;
  flags: string[];
  guidance_override?: string | null;
  disclaimer?: string | null;
}

export interface SupportResource {
  id: string;
  title: string;
  category:
    | "crisis_helpline"
    | "emergency_services"
    | "mental_health_care"
    | "primary_medical_care";
  region_code: string;
  contact: string;
  availability: string;
  description: string;
  tags: string[];
}

export interface CompanionChatRequest {
  session_id?: string | null;
  message: string;
  preferred_language?: string; // e.g. "auto", "en", "hi"
  region_code?: string;        // e.g. "IN", "US", "GB"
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
  status: "transcribed" | "stub";
}
```

## Example Browser Client Call

```ts
const API_BASE =
  import.meta.env.VITE_SUSHRUTA_API_URL ?? "http://localhost:8000";

export async function sendCompanionMessage(
  payload: CompanionChatRequest
): Promise<CompanionChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/companion/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? "Request failed");
  }
  return body.data;
}
```
