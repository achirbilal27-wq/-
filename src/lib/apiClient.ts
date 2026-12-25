import type { AdminContent } from "../components/AdminDashboard";

const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export class ApiClientError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

async function request<T>(
  idToken: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiClientError(0, "خدمة الخادم غير مهيأة بعد. يجب ضبط VITE_API_BASE_URL بعد نشر API.");
  }
  const headers = new Headers(init.headers);
  headers.set("Authorization", "Bearer " + idToken);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(API_BASE_URL + path, { ...init, headers });
  } catch {
    throw new ApiClientError(0, "تعذر الاتصال بخدمة المنصة الخلفية.");
  }
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      typeof payload.error === "string" ? payload.error : "حدث خطأ أثناء تنفيذ طلب الخادم."
    );
  }
  return payload as T;
}

export interface CmsResponse {
  content: unknown;
  revision: number;
}

export async function loadPublishedCms(idToken: string): Promise<CmsResponse> {
  return request<CmsResponse>(idToken, "/api/cms/published");
}

export async function loadCmsDraft(idToken: string): Promise<CmsResponse> {
  return request<CmsResponse>(idToken, "/api/admin/cms/draft");
}

export async function saveCmsDraft(idToken: string, content: AdminContent): Promise<{ saved: boolean; revision: number }> {
  return request(idToken, "/api/admin/cms/draft", {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
}

export async function publishCmsDraft(idToken: string): Promise<{ published: boolean; revision: number }> {
  return request(idToken, "/api/admin/cms/publish", { method: "POST", body: "{}" });
}

export async function createAppointmentRequest(
  idToken: string,
  input: {
    centerId: string;
    centerName: string;
    contactAlias: string;
    contactPhone: string;
    consentDataProcessing: true;
  }
): Promise<{ id: string; status: string }> {
  return request(idToken, "/api/appointments", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
