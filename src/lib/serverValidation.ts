import type {
  FAQItem,
  NewsArticle,
  RecoveryProgram,
  ServiceItem,
  TreatmentCenter,
} from "../types";

export interface AdminContent {
  programs: RecoveryProgram[];
  centers: TreatmentCenter[];
  services: ServiceItem[];
  news: NewsArticle[];
  faqs: FAQItem[];
}

export type AdminCollectionKey = keyof AdminContent;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isLocalizedText(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.ar === "string" &&
    typeof value.fr === "string" &&
    typeof value.en === "string" &&
    value.ar.length <= 12000 &&
    value.fr.length <= 12000 &&
    value.en.length <= 12000;
}

function isSafeImageSource(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim() || value.length > 600000) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(value)) return true;
  // Vite emits same-origin asset paths in production builds. Keep relative
  // paths local-only and reject protocol-relative or traversal paths.
  if (value.startsWith("/") && !value.startsWith("//") &&
      !value.includes("\\") && !value.split("/").includes("..")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validIds(value: unknown): value is Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length > 500) return false;
  const ids = value.map((item) => isRecord(item) ? item.id : null);
  return ids.every((id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id)) &&
    new Set(ids).size === ids.length;
}

export function isValidAdminCollection(key: AdminCollectionKey, value: unknown): boolean {
  if (!validIds(value)) return false;

  if (key === "programs") {
    return value.every((item) =>
      isLocalizedText(item.title) &&
      isLocalizedText(item.subtitle) &&
      isLocalizedText(item.description) &&
      ["cardBg", "btnBg", "btnHover", "iconColor", "accentText", "borderColor"]
        .every((field) => typeof item[field] === "string" && (item[field] as string).length <= 100) &&
      Array.isArray(item.modules) &&
      item.modules.length > 0 &&
      item.modules.length <= 100 &&
      new Set(item.modules.map((module) => isRecord(module) ? module.id : null)).size === item.modules.length &&
      item.modules.every((module) =>
        isRecord(module) &&
        typeof module.id === "string" &&
        /^[a-zA-Z0-9_-]{1,100}$/.test(module.id) &&
        isLocalizedText(module.title) &&
        isLocalizedText(module.description) &&
        typeof module.durationMinutes === "number" &&
        Number.isFinite(module.durationMinutes) &&
        module.durationMinutes >= 0 &&
        module.durationMinutes <= 1440 &&
        ["video", "exercise", "reading", "reflection"].includes(String(module.category))
      )
    );
  }

  if (key === "centers") {
    return value.every((item) =>
      isLocalizedText(item.name) &&
      isLocalizedText(item.wilaya) &&
      isLocalizedText(item.address) &&
      isLocalizedText(item.hours) &&
      typeof item.wilayaCode === "string" &&
      item.wilayaCode.length <= 4 &&
      typeof item.phone === "string" &&
      item.phone.length <= 40 &&
      ["public", "association", "hospital"].includes(String(item.type)) &&
      Array.isArray(item.specialties) &&
      item.specialties.length <= 40 &&
      item.specialties.every(isLocalizedText) &&
      typeof item.mapX === "number" &&
      Number.isFinite(item.mapX) &&
      typeof item.mapY === "number" &&
      Number.isFinite(item.mapY)
    );
  }

  if (key === "services") {
    return value.every((item) =>
      ["psychological", "social", "family", "legal"].includes(String(item.category)) &&
      isLocalizedText(item.title) &&
      isLocalizedText(item.summary) &&
      isLocalizedText(item.details) &&
      isLocalizedText(item.eligibility) &&
      typeof item.contactLine === "string" &&
      item.contactLine.length <= 160
    );
  }

  if (key === "news") {
    return value.every((item) =>
      isLocalizedText(item.title) &&
      isLocalizedText(item.subtitle) &&
      isLocalizedText(item.body) &&
      isLocalizedText(item.date) &&
      (item.image === undefined || isSafeImageSource(item.image))
    );
  }

  return value.every((item) => isLocalizedText(item.q) && isLocalizedText(item.a));
}

export function isValidAdminContent(value: unknown): value is AdminContent {
  if (!isRecord(value)) return false;
  const keys: AdminCollectionKey[] = ["programs", "centers", "services", "news", "faqs"];
  return Object.keys(value).every((key) => keys.includes(key as AdminCollectionKey)) &&
    keys.every((key) => isValidAdminCollection(key, value[key]));
}

export function parseCmsRevision(value: unknown): number | null {
  if (value === undefined) return 0;
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export interface AppointmentInput {
  centerId: string;
  centerName: string;
  contactAlias: string;
  contactPhone: string;
  consentDataProcessing: boolean;
}

export function validateAppointmentInput(value: unknown): AppointmentInput | null {
  if (!isRecord(value)) return null;
  const { centerId, centerName, contactAlias, contactPhone, consentDataProcessing } = value;
  if (typeof centerId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(centerId)) return null;
  if (typeof centerName !== "string" || centerName.trim().length < 2 || centerName.length > 180) return null;
  if (typeof contactAlias !== "string" || contactAlias.trim().length < 2 || contactAlias.length > 80) return null;
  if (typeof contactPhone !== "string" || !/^[+0-9() .-]{6,30}$/.test(contactPhone.trim())) return null;
  const phoneDigits = contactPhone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) return null;
  if (consentDataProcessing !== true) return null;
  return {
    centerId,
    centerName: centerName.trim(),
    contactAlias: contactAlias.trim(),
    contactPhone: contactPhone.trim(),
    consentDataProcessing: true,
  };
}

export type AppointmentStatus = "requested" | "accepted" | "declined" | "completed" | "cancelled";

export function canTransitionAppointment(
  current: AppointmentStatus,
  next: AppointmentStatus,
  actor: "owner" | "specialist" | "admin"
): boolean {
  if (actor === "owner") return current === "requested" && next === "cancelled";
  if (actor === "specialist") {
    return (current === "requested" && (next === "accepted" || next === "declined")) ||
      (current === "accepted" && next === "completed");
  }
  return (
    current === "requested" && ["accepted", "declined", "cancelled"].includes(next)
  ) || (current === "accepted" && ["completed", "cancelled"].includes(next));
}
