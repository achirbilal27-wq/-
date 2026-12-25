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
    throw new ApiClientError(0, "هذه الوظيفة تحتاج إلى خدمة خلفية غير متاحة في نسخة GitHub Pages الحالية.");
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

export async function saveCmsDraft(
  idToken: string,
  content: AdminContent,
  expectedRevision = 0
): Promise<{ saved: boolean; revision: number }> {
  return request(idToken, "/api/admin/cms/draft", {
    method: "PUT",
    body: JSON.stringify({ content, expectedRevision }),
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


export interface AppointmentRecord {
  id: string;
  createdByUid: string;
  centerId: string;
  centerName: string;
  contactAlias: string;
  contactPhone: string;
  status: "requested" | "accepted" | "declined" | "completed" | "cancelled";
  assignedSpecialistUid?: string;
  createdAt?: string;
}

export async function loadCurrentRole(idToken: string): Promise<{ uid: string; role: "recovering" | "family" | "specialist" | "admin" }> {
  return request(idToken, "/api/me");
}

export async function loadAdminAppointments(idToken: string): Promise<{ appointments: AppointmentRecord[] }> {
  return request(idToken, "/api/admin/appointments");
}

export async function provisionSpecialist(idToken: string, uid: string): Promise<{ assigned: boolean; uid: string }> {
  return request(idToken, "/api/admin/specialists/" + encodeURIComponent(uid), {
    method: "PUT",
    body: "{}",
  });
}

export async function assignAppointment(
  idToken: string,
  appointmentId: string,
  specialistUid: string
): Promise<{ assigned: boolean }> {
  return request(idToken, "/api/admin/appointments/" + encodeURIComponent(appointmentId) + "/assign", {
    method: "PUT",
    body: JSON.stringify({ specialistUid }),
  });
}

export async function loadSpecialistAppointments(idToken: string): Promise<{ appointments: AppointmentRecord[] }> {
  return request(idToken, "/api/specialist/appointments");
}

export async function updateSpecialistAppointment(
  idToken: string,
  appointmentId: string,
  status: "accepted" | "declined" | "completed"
): Promise<{ updated: boolean }> {
  return request(idToken, "/api/specialist/appointments/" + encodeURIComponent(appointmentId), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}


export interface CalmCard {
  headline: string;
  subline: string;
}

export async function createCalmCard(
  idToken: string,
  theme: "hope" | "patience" | "new_step" | "self_care",
  language: "ar" | "fr" | "en"
): Promise<CalmCard> {
  return request(idToken, "/api/calm-card", {
    method: "POST",
    body: JSON.stringify({ theme, language }),
  });
}


export async function loadMyAppointments(idToken: string): Promise<{ appointments: AppointmentRecord[] }> {
  return request(idToken, "/api/appointments/mine");
}

export async function cancelMyAppointment(idToken: string, appointmentId: string): Promise<{ cancelled: boolean }> {
  return request(idToken, "/api/appointments/" + encodeURIComponent(appointmentId) + "/cancel", {
    method: "POST",
    body: "{}",
  });
}

export async function removeSpecialistRole(idToken: string, uid: string): Promise<{ removed: boolean; restoredRole: string }> {
  return request(idToken, "/api/admin/specialists/" + encodeURIComponent(uid), {
    method: "DELETE",
  });
}


export async function askPlatformAssistant(
  idToken: string,
  message: string,
  language: "ar" | "fr" | "en"
): Promise<{ reply: string }> {
  return request(idToken, "/api/assistant", {
    method: "POST",
    body: JSON.stringify({ message, language }),
  });
}
