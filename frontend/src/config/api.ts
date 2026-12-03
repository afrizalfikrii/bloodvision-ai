import type { HealthResponse, ModelInfoResponse, PredictionResponse } from "@/types/bloodvision";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "http://127.0.0.1:8000";

export const API_ENDPOINTS = {
  root: `${API_BASE_URL}/`,
  health: `${API_BASE_URL}/health`,
  modelInfo: `${API_BASE_URL}/model-info`,
  predict: `${API_BASE_URL}/predict`,
} as const;

export class ApiError extends Error {
  status: number | null;
  isConnectionError: boolean;

  constructor(message: string, status: number | null = null, isConnectionError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isConnectionError = isConnectionError;
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: unknown; message?: unknown };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Gunakan pesan status HTTP jika respons bukan JSON
  }
  return `Permintaan gagal dengan status HTTP ${response.status}${response.statusText ? ` (${response.statusText})` : ""}.`;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(
      `Tidak dapat terhubung ke backend BloodVision di ${API_BASE_URL}. Pastikan server FastAPI sedang berjalan.`,
      null,
      true,
    );
  }

  if (!response.ok) {
    const detail = await parseErrorDetail(response);
    throw new ApiError(detail, response.status, false);
  }

  return (await response.json()) as T;
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>(API_ENDPOINTS.health, { method: "GET", signal });
}

export function fetchModelInfo(signal?: AbortSignal): Promise<ModelInfoResponse> {
  return requestJson<ModelInfoResponse>(API_ENDPOINTS.modelInfo, { method: "GET", signal });
}

export function classifyBloodCellImage(file: File, signal?: AbortSignal): Promise<PredictionResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  return requestJson<PredictionResponse>(API_ENDPOINTS.predict, {
    method: "POST",
    body: formData,
    signal,
  });
}
