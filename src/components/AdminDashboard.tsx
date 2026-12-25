import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Eye, FileJson, Move, Palette, RotateCcw, Save, Settings2, Type, Upload, X } from "lucide-react";
import { FAQItem, GalleryItem, Language, ManagedPage, NewsArticle, PlatformEvent, PlatformSurvey, RecoveryProgram, ServiceItem, TreatmentCenter } from "../types";
import { AdminControlStudio } from "./AdminControlStudio";
import { DEFAULT_ADMIN_SITE_CONFIG } from "./AdminControlStudio";
import type { AdminInterfaceCopy, AdminMediaAsset, AdminSiteConfig } from "./AdminControlStudio";
import { UI_COPY } from "../data/platformData";
import type { RecoveryCmsVersion } from "../lib/firebaseRest";

function ImageIconFallback() { return <Upload className="h-4 w-4" />; }

export interface AdminContent {
  programs: RecoveryProgram[];
  centers: TreatmentCenter[];
  services: ServiceItem[];
  news: NewsArticle[];
  faqs: FAQItem[];
  pages: ManagedPage[];
  events: PlatformEvent[];
  gallery: GalleryItem[];
  surveys: PlatformSurvey[];
}

type CollectionKey = keyof AdminContent;
export type VisualPatch = {
  text?: string;
  src?: string;
  color?: string;
  fontFamily?: string;
  x?: number;
  y?: number;
  order?: number;
  original?: { text?: string; src?: string; color?: string; fontFamily?: string; translate?: string; order?: string; tagName?: string; className?: string };
};
export type PatchMap = Record<string, VisualPatch>;
type Selection = { key: string; path: number[]; tag: string; kind: "text" | "image" | "element"; label: string };

const COLLECTIONS: { key: CollectionKey; label: string; labelEn: string }[] = [
  { key: "programs", label: "البرامج", labelEn: "Programs" },
  { key: "centers", label: "مراكز العلاج والمرافقة", labelEn: "Care centers" },
  { key: "services", label: "الخدمات", labelEn: "Services" },
  { key: "news", label: "الأخبار", labelEn: "News" },
  { key: "faqs", label: "الأسئلة الشائعة", labelEn: "FAQs" },
  { key: "pages", label: "الصفحات التعريفية", labelEn: "Information pages" },
  { key: "events", label: "الفعاليات", labelEn: "Events" },
  { key: "gallery", label: "المعرض", labelEn: "Gallery" },
  { key: "surveys", label: "الاستبيانات", labelEn: "Surveys" },
];
const FONTS = [
  { value: "", label: "الخط الأصلي" },
  { value: "Cairo, sans-serif", label: "Cairo" },
  { value: "Tajawal, sans-serif", label: "Tajawal" },
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Inter, sans-serif", label: "Inter" },
  { value: "Georgia, serif", label: "Georgia" },
];

function getElementPath(root: HTMLElement, element: HTMLElement): number[] | null {
  const path: number[] = [];
  let current: HTMLElement | null = element;
  while (current && current !== root) {
    const parent: HTMLElement | null = current.parentElement;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.children, current));
    current = parent;
  }
  return current === root ? path : null;
}

function resolveElementPath(root: HTMLElement, path: number[]): HTMLElement | null {
  let current: Element = root;
  for (const index of path) {
    const next = current.children.item(index);
    if (!next) return null;
    current = next;
  }
  return current instanceof HTMLElement ? current : null;
}

function applyText(el: HTMLElement, value: string) {
  const childNodes = Array.from(el.childNodes);
  const onlyTextAndBreaks = childNodes.every(
    (node) => node.nodeType === Node.TEXT_NODE || (node instanceof HTMLElement && node.tagName === "BR")
  );
  if (onlyTextAndBreaks && childNodes.some((node) => node instanceof HTMLElement && node.tagName === "BR")) {
    const parts = value.split(/\r?\n/);
    const rebuilt: Node[] = [];
    parts.forEach((part, index) => {
      rebuilt.push(document.createTextNode(part));
      if (index < parts.length - 1) rebuilt.push(document.createElement("br"));
    });
    el.replaceChildren(...rebuilt);
    return;
  }
  const directTextNodes = childNodes.filter((node) => node.nodeType === Node.TEXT_NODE);
  if (directTextNodes.length > 0) {
    directTextNodes[0].textContent = value;
    directTextNodes.slice(1).forEach((node) => node.parentNode?.removeChild(node));
  } else if (el.children.length > 0) {
    el.insertBefore(document.createTextNode(value), el.firstChild);
  } else {
    el.textContent = value;
  }
}

function routeKey(route: string, language: Language, path: number[]) {
  return route + "|" + language + ":" + path.join(".");
}

function getDirectText(el: HTMLElement): string {
  return Array.from(el.childNodes)
    .map((node) => node.nodeType === Node.TEXT_NODE ? node.textContent || "" : node instanceof HTMLElement && node.tagName === "BR" ? "\n" : "")
    .join("");
}

function restoreElement(el: HTMLElement, original: NonNullable<VisualPatch["original"]>) {
  if (original.text !== undefined) applyText(el, original.text);
  if (el instanceof HTMLImageElement && original.src !== undefined) el.src = original.src;
  el.style.color = original.color || "";
  el.style.fontFamily = original.fontFamily || "";
  el.style.translate = original.translate || "";
  el.style.order = original.order || "";
}

function rgbToHex(value: string): string {
  if (value.startsWith("#")) return value.slice(0, 7);
  const match = value.match(/\d+/g);
  if (!match || match.length < 3) return "#0d6241";
  return "#" + match.slice(0, 3).map((part) => Number(part).toString(16).padStart(2, "0")).join("");
}

function getEditableTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target.closest(".recovery-admin-layer")) return null;
  const image = target.closest("img");
  if (image instanceof HTMLImageElement) return image;
  return target.closest("h1,h2,h3,h4,h5,p,span,a,button,label,li,figcaption,blockquote") as HTMLElement | null
    || target.closest("section,article,header,footer,aside") as HTMLElement | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isLocalizedText(value: unknown): boolean {
  return isRecord(value) && typeof value.ar === "string" && typeof value.fr === "string" && typeof value.en === "string";
}

export function isValidAdminCollection(key: CollectionKey, value: unknown): boolean {
  if (!Array.isArray(value) || (value.length === 0 && key !== "events" && key !== "gallery" && key !== "surveys")) return false;
  const ids = value.map((item) => isRecord(item) ? item.id : null);
  if (!ids.every((id) => typeof id === "string" && id.trim().length > 0) || new Set(ids).size !== ids.length) return false;
  if (key === "programs") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.subtitle) && isLocalizedText(item.description)
    && [item.cardBg, item.btnBg, item.btnHover, item.iconColor, item.accentText, item.borderColor].every((field) => typeof field === "string")
    && Array.isArray(item.modules) && item.modules.length > 0 && item.modules.every((module) => isRecord(module)
      && typeof module.id === "string" && isLocalizedText(module.title) && isLocalizedText(module.description)
      && typeof module.durationMinutes === "number" && Number.isFinite(module.durationMinutes)
      && ["video", "exercise", "reading", "reflection"].includes(String(module.category))));
  if (key === "centers") return value.every((item) => isRecord(item)
    && isLocalizedText(item.name) && isLocalizedText(item.wilaya) && isLocalizedText(item.address) && isLocalizedText(item.hours)
    && typeof item.wilayaCode === "string" && typeof item.phone === "string"
    && ["public", "association", "hospital"].includes(String(item.type))
    && Array.isArray(item.specialties) && item.specialties.every(isLocalizedText)
    && typeof item.mapX === "number" && Number.isFinite(item.mapX)
    && typeof item.mapY === "number" && Number.isFinite(item.mapY));
  if (key === "services") return value.every((item) => isRecord(item)
    && ["psychological", "social", "family", "legal"].includes(String(item.category))
    && isLocalizedText(item.title) && isLocalizedText(item.summary) && isLocalizedText(item.details)
    && isLocalizedText(item.eligibility) && typeof item.contactLine === "string");
  if (key === "news") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.subtitle) && isLocalizedText(item.body)
    && isLocalizedText(item.date) && (item.image === undefined || isSafeImageSource(item.image)));
  if (key === "faqs") return value.every((item) => isRecord(item) && isLocalizedText(item.q) && isLocalizedText(item.a));
  if (key === "pages") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.intro) && isLocalizedText(item.body)
    && (item.image === undefined || isSafeImageSource(item.image)));
  if (key === "events") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.summary) && isLocalizedText(item.details)
    && isLocalizedText(item.date) && isLocalizedText(item.location)
    && ["upcoming", "past"].includes(String(item.status))
    && (item.image === undefined || isSafeImageSource(item.image)));
  if (key === "gallery") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.caption) && isLocalizedText(item.category)
    && isSafeImageSource(item.image));
  if (key === "surveys") return value.every((item) => isRecord(item)
    && isLocalizedText(item.title) && isLocalizedText(item.description)
    && typeof item.active === "boolean"
    && Array.isArray(item.questions) && item.questions.length > 0
    && item.questions.every((question) => isRecord(question)
      && typeof question.id === "string" && question.id.trim().length > 0
      && isLocalizedText(question.title) && typeof question.required === "boolean"
      && ["short_text", "long_text", "single_choice", "multiple_choice", "rating"].includes(String(question.type))
      && (["single_choice", "multiple_choice"].includes(String(question.type))
        ? Array.isArray(question.options) && question.options.length >= 2 && question.options.every(isLocalizedText)
        : question.options === undefined || Array.isArray(question.options))));
  return false;
}

export function isValidAdminContent(value: unknown): value is AdminContent {
  if (!isRecord(value)) return false;
  const required = ["programs", "centers", "services", "news", "faqs"] as const;
  if (!required.every((key) => isValidAdminCollection(key, value[key]))) return false;
  return (["pages", "events", "gallery", "surveys"] as const).every((key) =>
    value[key] === undefined || isValidAdminCollection(key, value[key])
  );
}

function isSafeImageSource(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(value)) return true;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isSafePatchMap(value: unknown): value is PatchMap {
  if (!isRecord(value)) return false;
  return Object.entries(value).every(([key, patch]) => {
    if (!key.includes(":") || !isRecord(patch)) return false;
    if (patch.text !== undefined && typeof patch.text !== "string") return false;
    if (patch.src !== undefined && !isSafeImageSource(patch.src)) return false;
    if (patch.color !== undefined && (typeof patch.color !== "string" || !/^#[0-9a-f]{6}$/i.test(patch.color))) return false;
    if (patch.fontFamily !== undefined && !FONTS.some((font) => font.value !== "" && font.value === patch.fontFamily)) return false;
    for (const coordinate of ["x", "y", "order"] as const) {
      if (patch[coordinate] !== undefined && (typeof patch[coordinate] !== "number" || !Number.isFinite(patch[coordinate]) || Math.abs(patch[coordinate]) > 10000)) return false;
    }
    return patch.original === undefined || isRecord(patch.original);
  });
}

export function isValidVisualPatchMap(value: unknown): value is PatchMap {
  return isSafePatchMap(value);
}

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminDashboard({
  open,
  onClose,
  onOpen,
  language,
  route,
  content,
  defaults,
  onContentChange,
  visualPatches,
  onVisualPatchesChange,
  siteConfig,
  onSiteConfigChange,
  interfaceCopy,
  onInterfaceCopyChange,
  mediaAssets,
  onMediaAssetsChange,
  onLoadVersions,
  onRestoreVersion,
  cmsStatus = "loading",
  cmsStatusMessage = "",
  onPublish,
  onManageAppointments,
}: {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  language: Language;
  route: string;
  content: AdminContent;
  defaults: AdminContent;
  onContentChange: (next: AdminContent) => void;
  visualPatches: PatchMap;
  onVisualPatchesChange: React.Dispatch<React.SetStateAction<PatchMap>>;
  siteConfig: AdminSiteConfig;
  onSiteConfigChange: (value: AdminSiteConfig) => void;
  interfaceCopy: AdminInterfaceCopy;
  onInterfaceCopyChange: (value: AdminInterfaceCopy) => void;
  mediaAssets: AdminMediaAsset[];
  onMediaAssetsChange: (value: AdminMediaAsset[]) => void;
  onLoadVersions?: () => Promise<RecoveryCmsVersion[]>;
  onRestoreVersion?: (versionId: string) => Promise<boolean>;
  cmsStatus?: "loading" | "saving" | "saved" | "published" | "error";
  cmsStatusMessage?: string;
  onPublish?: () => Promise<boolean>;
  onManageAppointments?: () => void;
}) {
  const [tab, setTab] = useState<"overview" | "settings" | "interface" | "media" | "visual" | "content" | "history" | "backup">("overview");
  const [mode, setMode] = useState<"browse" | "select" | "drag">("browse");
  const patches = visualPatches;
  const setPatches = onVisualPatchesChange;
  const [selected, setSelected] = useState<Selection | null>(null);
  const selectedElement = useRef<HTMLElement | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftColor, setDraftColor] = useState("#0d6241");
  const [draftFont, setDraftFont] = useState("");
  const [draftX, setDraftX] = useState(0);
  const [draftY, setDraftY] = useState(0);
  const [draftOrder, setDraftOrder] = useState(0);
  const [draftImage, setDraftImage] = useState("");
  const [collection, setCollection] = useState<CollectionKey>("programs");
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonError, setJsonError] = useState("");
  
  const [message, setMessage] = useState("");
  const [showPatchList, setShowPatchList] = useState(false);
  const [versions, setVersions] = useState<RecoveryCmsVersion[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ element: HTMLElement; key: string; startX: number; startY: number; baseX: number; baseY: number; pointerId: number; original: NonNullable<VisualPatch["original"]> } | null>(null);

  const isArabic = language === "ar";
  const collectionLabel = useMemo(() => COLLECTIONS.find((item) => item.key === collection)?.label || "", [collection]);

useEffect(() => {
    const root = document.getElementById("root");
    if (!root) return;
    Object.entries(patches).forEach(([key, patch]) => {
      const prefix = route + "|" + language + ":";
      if (!key.startsWith(prefix)) return;
      const path = key.slice(prefix.length).split(".").filter(Boolean).map(Number);
      const element = resolveElementPath(root, path);
      if (!element || element.closest(".recovery-admin-layer")) return;
      if (patch.original?.tagName && element.tagName.toLowerCase() !== patch.original.tagName) return;
      if (patch.original?.className && element.className !== patch.original.className) return;
      if (patch.text !== undefined && !(element instanceof HTMLImageElement)) {
        const directText = getDirectText(element);
        if (patch.original?.text !== undefined && directText !== patch.original.text && directText !== patch.text) return;
        applyText(element, patch.text);
      }
      if (element instanceof HTMLImageElement && isSafeImageSource(patch.src)) {
        const currentSrc = element.getAttribute("src") || element.src;
        if (patch.original?.src && currentSrc !== patch.original.src && currentSrc !== patch.src) return;
        element.src = patch.src;
      }
      if (patch.color) element.style.color = patch.color;
      if (patch.fontFamily) element.style.fontFamily = patch.fontFamily;
      if (patch.x !== undefined || patch.y !== undefined) element.style.translate = (patch.x || 0) + "px " + (patch.y || 0) + "px";
      if (patch.order !== undefined) element.style.order = String(patch.order);
    });
  });

  useEffect(() => {
    setJsonDraft(JSON.stringify(content[collection], null, 2));
    setJsonError("");
  }, [collection, content]);

  useEffect(() => {
    if (mode === "browse" || open) return;
    const root = document.getElementById("root");
    if (!root) return;
    root.classList.add(mode === "select" ? "recovery-admin-select-mode" : "recovery-admin-drag-mode");

    const onClick = (event: MouseEvent) => {
      if (mode !== "select") return;
      const element = getEditableTarget(event.target);
      if (!element || !root.contains(element)) return;
      const path = getElementPath(root, element);
      if (!path) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const image = element instanceof HTMLImageElement;
      const key = routeKey(route, language, path);
      selectedElement.current = element;
      const hasDirectText = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim())
      );
      setSelected({
        key,
        path,
        tag: element.tagName.toLowerCase(),
        kind: image ? "image" : hasDirectText ? "text" : "element",
        label: (element.innerText || element.tagName.toLowerCase()).trim().slice(0, 90),
      });
      const patch = patches[key] || {};
      setDraftText(image || !hasDirectText ? "" : element.innerText || element.textContent || "");
      setDraftColor(rgbToHex(patch.color || getComputedStyle(element).color));
      setDraftFont(patch.fontFamily || "");
      setDraftX(patch.x || 0);
      setDraftY(patch.y || 0);
      setDraftOrder(patch.order || 0);
      setDraftImage(image ? element.currentSrc || element.src : "");
    };

    const onPointerDown = (event: PointerEvent) => {
      if (mode !== "drag" || event.button !== 0) return;
      const element = getEditableTarget(event.target);
      if (!element || !root.contains(element)) return;
      const path = getElementPath(root, element);
      if (!path) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const key = routeKey(route, language, path);
      const patch = patches[key] || {};
      const capturedOriginal = {
        color: element.style.color,
        fontFamily: element.style.fontFamily,
        translate: element.style.translate,
        order: element.style.order,
        tagName: element.tagName.toLowerCase(),
        className: element.className,
      };
      const original = { ...capturedOriginal, ...(patch.original || {}) };
      dragRef.current = {
        element,
        key,
        startX: event.clientX,
        startY: event.clientY,
        baseX: patch.x || 0,
        baseY: patch.y || 0,
        pointerId: event.pointerId,
        original,
      };
      element.classList.add("recovery-admin-dragging");
      try { element.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const x = Math.round(drag.baseX + event.clientX - drag.startX);
      const y = Math.round(drag.baseY + event.clientY - drag.startY);
      drag.element.style.translate = x + "px " + y + "px";
    };

    const onPointerUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const x = Math.round(drag.baseX + event.clientX - drag.startX);
      const y = Math.round(drag.baseY + event.clientY - drag.startY);
      drag.element.classList.remove("recovery-admin-dragging");
      drag.element.style.translate = x + "px " + y + "px";
      const previousPatch = patches[drag.key] || {};
      setPatches((prev) => ({ ...prev, [drag.key]: { ...previousPatch, original: drag.original, x, y } }));
      dragRef.current = null;
      setMessage(isArabic ? "تم حفظ موقع العنصر." : "Element position saved.");
    };

    root.addEventListener("click", onClick, true);
    root.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
    return () => {
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      root.classList.remove("recovery-admin-select-mode", "recovery-admin-drag-mode");
    };
  }, [mode, open, route, patches, isArabic]);

  const saveSelected = () => {
    if (!selected || !selectedElement.current) return;
    const element = selectedElement.current;
    const previousPatch = patches[selected.key];
    const capturedOriginal = {
      text: selected.kind === "text" ? getDirectText(element) : undefined,
      src: selected.kind === "image" && element instanceof HTMLImageElement ? element.getAttribute("src") || element.src : undefined,
      color: element.style.color,
      fontFamily: element.style.fontFamily,
      translate: element.style.translate,
      order: element.style.order,
      tagName: element.tagName.toLowerCase(),
      className: element.className,
    };
    const original = { ...capturedOriginal, ...(previousPatch?.original || {}) };
    if (selected.kind === "image" && !isSafeImageSource(draftImage)) {
      setMessage(isArabic ? "أدخل رابط صورة HTTP/HTTPS صالحاً أو ارفع صورة من جهازك." : "Use a valid HTTP/HTTPS image URL or upload an image.");
      return;
    }
    const nextPatch: VisualPatch = {
      original,
      text: selected.kind === "text" ? draftText : undefined,
      src: selected.kind === "image" ? draftImage : undefined,
      color: draftColor,
      fontFamily: draftFont || undefined,
      x: draftX,
      y: draftY,
      order: draftOrder,
    };
    const cleaned = Object.fromEntries(Object.entries(nextPatch).filter(([, value]) => value !== undefined));
    if (selected.kind === "text") {
      applyText(selectedElement.current, draftText);
    } else if (selectedElement.current instanceof HTMLImageElement && draftImage) {
      selectedElement.current.src = draftImage;
    }
    selectedElement.current.style.color = draftColor;
    selectedElement.current.style.fontFamily = draftFont;
    selectedElement.current.style.translate = draftX + "px " + draftY + "px";
    selectedElement.current.style.order = String(draftOrder);
    setPatches((prev) => ({ ...prev, [selected.key]: cleaned }));
    setMessage(isArabic ? "تم تطبيق التعديل وسيُحفظ ضمن مسودة المنصة." : "Element changes applied to the CMS draft.");
  };

  const resetSelected = () => {
    if (!selected) return;
    const next = { ...patches };
    delete next[selected.key];
    const original = patches[selected.key]?.original;
    if (original && selectedElement.current) {
      restoreElement(selectedElement.current, original);
      
    } else {
      
      setPatches(next);
      window.location.reload();
      return;
    }
    setPatches(next);
    selectedElement.current = null;
    setSelected(null);
    setMessage(isArabic ? "أعيد العنصر إلى تنسيقه الأصلي." : "Element restored to its original appearance.");
  };

  const compressImage = (file: File) => {
    const reader = new FileReader();
    reader.onerror = () => setMessage(isArabic ? "تعذر قراءة الصورة." : "Could not read image.");
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => setMessage(isArabic ? "صيغة الصورة غير مدعومة." : "Unsupported image format.");
      image.onload = () => {
        const maxDimension = 1800;
        const ratio = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        const context = canvas.getContext("2d");
        if (!context) return;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        setDraftImage(outputType === "image/png" ? canvas.toDataURL(outputType) : canvas.toDataURL(outputType, 0.86));
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const saveCollection = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      if (!isValidAdminCollection(collection, parsed)) {
        throw new Error("بنية المجموعة غير صالحة. تحقق من الحقول متعددة اللغات والمعرّفات والحقول المطلوبة.");
      }
      onContentChange({ ...content, [collection]: parsed } as AdminContent);
      setJsonError("");
      setMessage(isArabic ? "تم حفظ مجموعة " + collectionLabel + " وتطبيقها على المنصة." : collectionLabel + " saved and applied.");
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "Invalid JSON");
    }
  };

  const exportBackup = () => {
    downloadJson("recovery-dz-admin-backup.json", {
      format: "recovery-dz-admin-backup",
      version: 4,
      exportedAt: new Date().toISOString(),
      content,
      visualPatches: patches,
      siteConfig,
      interfaceCopy,
      mediaAssets,
    });
  };

  const importBackup = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.format !== "recovery-dz-admin-backup" || ![1, 2, 3, 4].includes(parsed?.version)) {
        throw new Error("ملف النسخة الاحتياطية غير متوافق.");
      }
      if (!isValidAdminContent(parsed.content)) throw new Error("بيانات المحتوى غير مكتملة أو غير متوافقة مع Recovery DZ.");
      if (!isSafePatchMap(parsed.visualPatches)) {
        throw new Error("بيانات تنسيق العناصر غير صالحة.");
      }
      const summary = isArabic
        ? "سيتم استبدال بيانات المنصة الحالية. البرامج: " + parsed.content.programs.length
          + "، المراكز: " + parsed.content.centers.length
          + "، الخدمات: " + parsed.content.services.length
          + "، الأخبار: " + parsed.content.news.length
          + "، الأسئلة: " + parsed.content.faqs.length
          + "، الصفحات: " + (parsed.content.pages?.length || 0)
          + "، الفعاليات: " + (parsed.content.events?.length || 0)
          + "، عناصر المعرض: " + (parsed.content.gallery?.length || 0)
          + "، الاستبيانات: " + (parsed.content.surveys?.length || 0)
          + ". هل تريد متابعة الاستيراد؟"
        : "The backup will replace current platform content. Programs: " + parsed.content.programs.length
          + ", centers: " + parsed.content.centers.length
          + ", services: " + parsed.content.services.length
          + ", news: " + parsed.content.news.length
          + ", FAQs: " + parsed.content.faqs.length
          + ", pages: " + (parsed.content.pages?.length || 0)
          + ", events: " + (parsed.content.events?.length || 0)
          + ", gallery items: " + (parsed.content.gallery?.length || 0)
          + ", surveys: " + (parsed.content.surveys?.length || 0) + ". Continue?";
      if (!window.confirm(summary)) return;
      if (parsed.version >= 2) {
        const studio = await import("./AdminControlStudio");
        if (!studio.isValidAdminSiteConfig(parsed.siteConfig)
          || !studio.isValidAdminInterfaceCopy(parsed.interfaceCopy)
          || !studio.isValidAdminMediaAssets(parsed.mediaAssets)) {
          throw new Error("إعدادات الهوية أو نصوص الواجهة أو مكتبة الوسائط غير صالحة.");
        }
        onSiteConfigChange(parsed.siteConfig);
        onInterfaceCopyChange(parsed.interfaceCopy);
        onMediaAssetsChange(parsed.mediaAssets);
      }
      onContentChange(parsed.content);
      setPatches(parsed.visualPatches as PatchMap);
      setMessage(isArabic ? "تم استيراد تعديلات الإدارة بنجاح." : "Admin backup imported.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed.");
    }
  };

  const startVisual = (nextMode: "select" | "drag") => {
    setTab("visual");
    setMode(nextMode);
    setSelected(null);
    selectedElement.current = null;
    onClose();
  };

  const restoreVisual = () => {
    if (!window.confirm(isArabic ? "إزالة جميع تنسيقات ومواقع العناصر التي حفظتها لوحة الإدارة؟" : "Remove all visual edits saved by the admin panel?")) return;
    const root = document.getElementById("root");
    let needsReload = false;
    Object.entries(patches).forEach(([key, patch]) => {
      const prefix = route + "|" + language + ":";
      if (!key.startsWith(prefix)) return;
      const path = key.slice(prefix.length).split(".").filter(Boolean).map(Number);
      const element = root ? resolveElementPath(root, path) : null;
      if (!element) return;
      if (patch.original) restoreElement(element, patch.original);
      else needsReload = true;
    });
    
    setPatches({});
    setSelected(null);
    selectedElement.current = null;
    if (needsReload) window.location.reload();
    setMessage(isArabic ? "تمت إزالة تعديلات المظهر فقط." : "Visual overrides removed.");
  };

  const restoreContent = () => {
    if (!window.confirm(isArabic ? "استعادة جميع محتويات وإعدادات Recovery DZ إلى القيم الأصلية؟" : "Restore all Recovery DZ content and site settings to repository defaults?")) return;
    onContentChange(defaults);
    onSiteConfigChange(structuredClone(DEFAULT_ADMIN_SITE_CONFIG));
    onInterfaceCopyChange(structuredClone(UI_COPY));
    onMediaAssetsChange([]);
    setPatches({});
    setMessage(isArabic ? "تمت استعادة محتويات وإعدادات Recovery DZ الأصلية." : "Recovery DZ content and site settings restored to repository defaults.");
  };

  const changeTab = (next: typeof tab) => {
    setTab(next);
    setMode("browse");
    setSelected(null);
    selectedElement.current = null;
  };

  const tabs = [
    { id: "overview" as const, label: isArabic ? "الرئيسية" : "Overview", icon: <Settings2 className="h-4 w-4" /> },
    { id: "settings" as const, label: isArabic ? "الإعدادات والتصميم" : "Settings & design", icon: <Settings2 className="h-4 w-4" /> },
    { id: "interface" as const, label: isArabic ? "نصوص الواجهة" : "Interface text", icon: <Type className="h-4 w-4" /> },
    { id: "media" as const, label: isArabic ? "مكتبة الوسائط" : "Media library", icon: <ImageIconFallback /> },
    { id: "visual" as const, label: isArabic ? "التعديل البصري" : "Visual editor", icon: <Eye className="h-4 w-4" /> },
    { id: "history" as const, label: isArabic ? "سجل الإصدارات" : "Version history", icon: <RotateCcw className="h-4 w-4" /> },
    { id: "content" as const, label: isArabic ? "إدارة المحتوى" : "Content", icon: <Type className="h-4 w-4" /> },
    { id: "backup" as const, label: isArabic ? "النسخ الاحتياطي" : "Backup", icon: <FileJson className="h-4 w-4" /> },
  ];

  return (
    <>
      {open && (
        <div className="recovery-admin-layer fixed inset-0 z-[90] flex items-center justify-center bg-[#071b25]/55 p-2 sm:p-5" dir={isArabic ? "rtl" : "ltr"}>
          <div className="w-full max-w-6xl max-h-[94vh] overflow-hidden rounded-3xl bg-[#f7fbfc] shadow-2xl border border-[#cfe1e2] flex flex-col">
            <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#0b5038] text-white">
              <div className="min-w-0">
                <p className="text-xs text-emerald-100">RECOVERY DZ · ADMIN CONTROL CENTER</p>
                <h2 className="text-lg sm:text-xl font-extrabold">{isArabic ? "مرحبا بك في مساحتك الشخصية ايها المسؤول" : "Administration dashboard"}</h2>
                <p className="text-[11px] text-emerald-100 mt-0.5">{isArabic ? "إدارة مستقلة — لا تغيّر الإعدادات الأصلية دون إجراء صريح" : "Separate editor — repository defaults remain untouched until an explicit change."}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="hidden sm:inline text-[10px] font-semibold text-emerald-100"
                  title={cmsStatusMessage || undefined}
                  aria-live="polite"
                >
                  {cmsStatus === "loading" ? (isArabic ? "تحميل السحابة..." : "Cloud loading...")
                    : cmsStatus === "saving" ? (isArabic ? "حفظ المسودة..." : "Saving draft...")
                    : cmsStatus === "saved" ? (isArabic ? "المسودة محفوظة" : "Draft saved")
                    : cmsStatus === "published" ? (isArabic ? "تم النشر" : "Published")
                    : (isArabic ? "الخادم غير متاح" : "API unavailable")}
                </span>
                <button
                  type="button"
                  onClick={onManageAppointments}
                  disabled={!onManageAppointments}
                  className="px-3 py-2 rounded-xl bg-white/15 text-white text-xs font-extrabold border border-white/20 disabled:opacity-50"
                >
                  {isArabic ? "المواعيد والمختصون" : "Appointments"}
                </button>
                <button
                  type="button"
                  onClick={() => { void onPublish?.(); }}
                  disabled={!onPublish || cmsStatus === "loading" || cmsStatus === "saving"}
                  className="px-3 py-2 rounded-xl bg-white text-[#0b5038] text-xs font-extrabold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isArabic ? "نشر المحتوى" : "Publish"}
                </button>
                <button type="button" onClick={onClose} className="p-2 rounded-xl bg-white/10 hover:bg-white/20" aria-label="Close admin dashboard"><X className="w-5 h-5" /></button>
              </div>
            </header>

            <div className="flex flex-wrap gap-1.5 px-3 sm:px-5 py-3 bg-white border-b border-[#dbe8e9]">
              {tabs.map((item) => (
                <button key={item.id} type="button" onClick={() => changeTab(item.id)} className={"inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold " + (tab === item.id ? "bg-[#0d6241] text-white" : "bg-[#eef5f5] text-[#31515d] hover:bg-[#e0eeee]")}>
                  {item.icon}{item.label}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto p-4 sm:p-6 space-y-5">
              {cmsStatus === "error" && (
                <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  {cmsStatusMessage || (isArabic ? "تعذر الاتصال بالخادم. تغييرات المحرر لن تُنشر حتى عودة الاتصال." : "The API is unavailable. Editor changes cannot be published until the connection is restored.")}
                </div>
              )}

              {tab === "overview" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {COLLECTIONS.map((item) => (
                      <div key={item.key} className="rounded-2xl border border-[#dbe8e9] bg-white p-4">
                        <p className="text-xs text-[#607782]">{item.label}</p>
                        <p className="text-2xl font-extrabold text-[#0d6241] tabular-nums">{content[item.key].length}</p>
                        <p className="text-[11px] text-[#78909a]">{isArabic ? "عنصر قابل للإدارة" : "Manageable items"}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-[#cfe1e2] bg-white p-5 space-y-3">
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "أدوات التحكم المتاحة" : "Available controls"}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-[#355260]">
                      <p>• {isArabic ? "تعديل أي نص أو صورة بالنقر عليها مباشرة." : "Click text and images to edit them in place."}</p>
                      <p>• {isArabic ? "تحريك العناصر بالسحب واللمس وحفظ المواقع." : "Drag elements with mouse or touch and save positions."}</p>
                      <p>• {isArabic ? "تعديل لون النص والخط والترتيب." : "Change text color, font, and order."}</p>
                      <p>• {isArabic ? "إدارة البرامج والمراكز والخدمات والأخبار والصفحات والفعاليات والمعرض والاستبيانات." : "Manage programs, centers, services, news, pages, events, gallery items, and surveys."}</p>
                      <p>• {isArabic ? "رفع الصور وضغطها قبل حفظها." : "Upload and compress images before saving."}</p>
                      <p>• {isArabic ? "تصدير واستيراد نسخة إدارة منفصلة." : "Export and import a separate admin backup."}</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#d6e5e6] bg-[#f0f8f5] p-4 text-sm text-[#31564a]">
                    {isArabic ? "لا يتم نقل معلومات دار الشباب. يبدأ المحرر ببيانات Recovery DZ الحالية، ولا تُحفظ أي تغييرات قبل ضغط زر الحفظ." : "No Dar Chabab information is imported. The editor uses the current Recovery DZ content and only saves after an explicit action."}
                  </div>
                </>
              )}

              {tab === "settings" && <AdminControlStudio view="settings" language={language} siteConfig={siteConfig} onSiteConfigChange={onSiteConfigChange} interfaceCopy={interfaceCopy} onInterfaceCopyChange={onInterfaceCopyChange} mediaAssets={mediaAssets} onMediaAssetsChange={onMediaAssetsChange} />}
              {tab === "interface" && <AdminControlStudio view="interface" language={language} siteConfig={siteConfig} onSiteConfigChange={onSiteConfigChange} interfaceCopy={interfaceCopy} onInterfaceCopyChange={onInterfaceCopyChange} mediaAssets={mediaAssets} onMediaAssetsChange={onMediaAssetsChange} />}
              {tab === "media" && <AdminControlStudio view="media" language={language} siteConfig={siteConfig} onSiteConfigChange={onSiteConfigChange} interfaceCopy={interfaceCopy} onInterfaceCopyChange={onInterfaceCopyChange} mediaAssets={mediaAssets} onMediaAssetsChange={onMediaAssetsChange} />}

              {tab === "visual" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white border border-[#dbe8e9] p-5 space-y-3">
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "وضع التعديل البصري" : "Visual editing mode"}</h3>
                    <p className="text-sm text-[#607782]">{isArabic ? "اختر أسلوب التعديل، ثم أغلق اللوحة وحدد العنصر من الصفحة." : "Choose an editing mode, close this panel, then select an element on the page."}</p>
                    <button type="button" onClick={() => startVisual("select")} className="w-full rounded-xl bg-[#0d6241] text-white font-bold py-3 inline-flex justify-center items-center gap-2"><Eye className="w-4 h-4" />{isArabic ? "بدء النقر للتعديل" : "Start click-to-edit"}</button>
                    <button type="button" onClick={() => startVisual("drag")} className="w-full rounded-xl bg-[#e6f4ec] text-[#0d6241] font-bold py-3 inline-flex justify-center items-center gap-2"><Move className="w-4 h-4" />{isArabic ? "بدء تحريك العناصر" : "Start drag-to-move"}</button>
                    <button type="button" onClick={() => { setMode("browse"); setSelected(null); onClose(); }} className="w-full rounded-xl bg-[#eef5f5] text-[#355260] font-bold py-3">{isArabic ? "تصفح عادي" : "Browse normally"}</button>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#dbe8e9] p-5 space-y-3">
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "تنسيقات ومواقع العناصر" : "Saved visual overrides"}</h3>
                    <p className="text-3xl font-extrabold text-[#0d6241] tabular-nums">{Object.keys(patches).length}</p>
                    <p className="text-xs text-[#607782]">{isArabic ? "عنصر محفوظ له تنسيق أو نص أو موقع مخصص." : "Elements with saved text, style, image, or position overrides."}</p>
                    <button type="button" onClick={() => setShowPatchList((v) => !v)} className="text-sm font-bold text-[#0d6241] underline">{showPatchList ? (isArabic ? "إخفاء التفاصيل" : "Hide details") : (isArabic ? "عرض العناصر المعدلة" : "Show edited elements")}</button>
                    {showPatchList && <div className="max-h-32 overflow-y-auto text-[11px] text-[#607782] break-all space-y-1">{Object.keys(patches).map((key) => <p key={key}>{key}</p>)}</div>}
                    <button type="button" onClick={restoreVisual} className="w-full rounded-xl border border-red-200 text-red-700 py-2.5 text-sm font-bold inline-flex justify-center items-center gap-2"><RotateCcw className="w-4 h-4" />{isArabic ? "إعادة جميع التنسيقات والمواقع" : "Reset all visual edits"}</button>
                  </div>
                </div>
              )}

              {tab === "content" && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white border border-[#dbe8e9] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "محرر مجموعات المحتوى" : "Content collection editor"}</h3>
                        <p className="text-xs text-[#607782]">{isArabic ? "يمكنك تعديل وإضافة وحذف وإعادة ترتيب العناصر عبر JSON. يجب أن يحتفظ كل عنصر بمعرّف id فريد." : "Edit, add, delete, or reorder records as JSON. Each record must keep a unique id."}</p>
                      </div>
                      <select value={collection} onChange={(e) => setCollection(e.target.value as CollectionKey)} className="rounded-xl border border-[#ccdcde] bg-[#f7fbfc] px-3 py-2 text-sm font-bold">
                        {COLLECTIONS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                      </select>
                    </div>
                    <p className="text-xs text-[#78909a]">{collectionLabel} · {content[collection].length} {isArabic ? "عنصر" : "items"}</p>
                    <textarea value={jsonDraft} onChange={(e) => setJsonDraft(e.target.value)} spellCheck={false} dir="ltr" className="w-full min-h-[340px] rounded-xl border border-[#cadbdd] bg-[#102b34] text-[#d9f4e5] p-4 font-mono text-xs leading-relaxed resize-y" />
                    {jsonError && <p role="alert" className="text-sm text-red-700">{jsonError}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={saveCollection} className="inline-flex items-center gap-2 rounded-xl bg-[#0d6241] text-white px-4 py-2.5 text-sm font-bold"><Save className="w-4 h-4" />{isArabic ? "حفظ المجموعة" : "Save collection"}</button>
                      <button type="button" onClick={() => setJsonDraft(JSON.stringify(content[collection], null, 2))} className="rounded-xl bg-[#eef5f5] text-[#355260] px-4 py-2.5 text-sm font-bold">{isArabic ? "إلغاء التغييرات" : "Discard edits"}</button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    {isArabic ? "تنبيه: هذا المحرر لا يغيّر بيانات التقدم الشخصي أو تفضيلات المستخدم أو سجل المفكرة؛ يشمل مجموعات محتوى المنصة الحالية والصفحات والفعاليات والمعرض والاستبيانات." : "This editor does not modify personal progress, user preferences, or mood journal data. It manages platform collections, information pages, events, gallery items, and surveys."}
                  </div>
                </div>
              )}

              {tab === "history" && (
                <div className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "الإصدارات المنشورة" : "Published versions"}</h3>
                      <p className="text-xs text-[#607782]">{isArabic ? "كل عملية نشر تحفظ لقطة غير قابلة للتعديل. الاستعادة تعيدها إلى المسودة فقط ولا تنشرها تلقائياً." : "Each publish stores an immutable snapshot. Restore places it in the draft; it does not publish automatically."}</p>
                    </div>
                    <button type="button" disabled={!onLoadVersions || historyLoading} onClick={async () => {
                      setHistoryLoading(true); setHistoryError("");
                      try { setVersions(await onLoadVersions!()); }
                      catch (error) { setHistoryError(error instanceof Error ? error.message : "تعذر تحميل سجل الإصدارات."); }
                      finally { setHistoryLoading(false); }
                    }} className="rounded-xl bg-[#0d6241] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                      {historyLoading ? (isArabic ? "جارٍ التحميل..." : "Loading...") : (isArabic ? "تحديث السجل" : "Refresh history")}
                    </button>
                  </div>
                  {historyError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{historyError}</p>}
                  {versions.length === 0 && <p className="rounded-xl bg-[#f7fbfc] p-4 text-xs text-[#78909a]">{isArabic ? "لا توجد إصدارات محفوظة بعد، أو لم يتم تحميل السجل." : "No saved versions yet, or the history has not been loaded."}</p>}
                  <div className="space-y-2">
                    {versions.map((version) => (
                      <div key={version.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e0ebec] p-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-[#0c2b3c]">{isArabic ? "الإصدار" : "Revision"} #{version.revision}</p>
                          <p className="text-[11px] text-[#78909a]" dir="ltr">{version.createdAt ? new Date(version.createdAt).toLocaleString(language) : version.id}</p>
                        </div>
                        <button type="button" disabled={!onRestoreVersion || historyLoading} onClick={async () => {
                          if (!window.confirm(isArabic ? "استعادة هذا الإصدار إلى المسودة الحالية؟ لن يتم نشره تلقائياً." : "Restore this version to the current draft? It will not be published automatically.")) return;
                          setHistoryLoading(true); setHistoryError("");
                          try {
                            const ok = await onRestoreVersion!(version.id);
                            if (!ok) throw new Error("تعذرت استعادة الإصدار.");
                            setMessage(isArabic ? "تمت استعادة الإصدار إلى المسودة. راجع المعاينة ثم انشر عند الجاهزية." : "Version restored to draft. Review it before publishing.");
                            setVersions(await onLoadVersions!());
                          } catch (error) { setHistoryError(error instanceof Error ? error.message : "تعذرت استعادة الإصدار."); }
                          finally { setHistoryLoading(false); }
                        }} className="rounded-xl bg-[#e6f4ec] px-3 py-2 text-xs font-bold text-[#0d6241] disabled:opacity-50">
                          {isArabic ? "استعادة كمسودة" : "Restore as draft"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {tab === "backup" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white border border-[#dbe8e9] p-5 space-y-3">
                    <Download className="w-8 h-8 text-[#0d6241]" />
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "تصدير نسخة الإدارة" : "Export admin backup"}</h3>
                    <p className="text-sm text-[#607782]">{isArabic ? "تتضمن المحتوى والإعدادات ونصوص اللغات ومكتبة الوسائط والتعديلات البصرية." : "Includes all content collections, information pages, events, gallery items, surveys, site settings, interface translations, media assets, and visual edits."}</p>
                    <button type="button" onClick={exportBackup} className="w-full rounded-xl bg-[#0d6241] text-white py-3 font-bold">{isArabic ? "تحميل ملف JSON" : "Download JSON backup"}</button>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#dbe8e9] p-5 space-y-3">
                    <Upload className="w-8 h-8 text-[#0d6241]" />
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "استيراد نسخة الإدارة" : "Import admin backup"}</h3>
                    <p className="text-sm text-[#607782]">{isArabic ? "يقبل فقط ملف Recovery DZ Admin Backup بالإصدار المدعوم." : "Only a supported Recovery DZ admin backup can be imported."}</p>
                    <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void importBackup(file); e.currentTarget.value = ""; }} />
                    <button type="button" onClick={() => importRef.current?.click()} className="w-full rounded-xl bg-[#e6f4ec] text-[#0d6241] py-3 font-bold">{isArabic ? "اختيار ملف JSON" : "Choose JSON file"}</button>
                  </div>
                  <div className="md:col-span-2 rounded-2xl bg-white border border-[#dbe8e9] p-5 space-y-3">
                    <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "استعادة بيانات Recovery DZ الأصلية" : "Restore Recovery DZ defaults"}</h3>
                    <p className="text-sm text-[#607782]">{isArabic ? "يعيد محتوى المنصة وهوية الموقع ونصوص الواجهة والوسائط والتعديلات البصرية إلى القيم الأصلية. لا يمس حسابات المستخدمين أو تقدمهم أو تفضيلاتهم أو مفكراتهم." : "Restores Recovery DZ content, branding, interface text, media, and visual edits to repository defaults. User accounts and private progress remain untouched."}</p>
                    <button type="button" onClick={restoreContent} className="rounded-xl border border-red-200 text-red-700 px-4 py-2.5 text-sm font-bold">{isArabic ? "استعادة جميع إعدادات ومحتوى المنصة" : "Restore all platform content and settings"}</button>
                  </div>
                </div>
              )}
              {message && <p role="status" className="text-sm font-semibold text-[#0d6241]">{message}</p>}
              
            </div>
            <footer className="px-4 sm:px-6 py-3 bg-white border-t border-[#dbe8e9] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#718792]">Recovery DZ · {isArabic ? "إعدادات المنصة الأصلية محفوظة" : "Repository defaults preserved"}</span>
              <button type="button" onClick={onClose} className="rounded-xl bg-[#0d6241] text-white px-5 py-2 text-sm font-bold">{isArabic ? "إغلاق اللوحة" : "Close dashboard"}</button>
            </footer>
          </div>
        </div>
      )}

      {!open && mode !== "browse" && (
        <div className="recovery-admin-layer fixed bottom-3 inset-x-3 sm:inset-x-auto sm:end-4 z-[85] flex items-center justify-center sm:justify-end gap-2" dir={isArabic ? "rtl" : "ltr"}>
          <div className="rounded-2xl bg-[#102b34] text-white shadow-xl p-2 flex flex-wrap items-center justify-center gap-2">
            <span className="px-2 text-[11px] font-bold">{mode === "select" ? (isArabic ? "انقر عنصراً لتعديله" : "Select an element") : (isArabic ? "اسحب العنصر لتحريكه" : "Drag an element")}</span>
            <button type="button" onClick={() => setMode(mode === "select" ? "drag" : "select")} className="rounded-lg bg-white/10 px-3 py-2 text-[11px] font-bold">{mode === "select" ? (isArabic ? "تحريك" : "Move") : (isArabic ? "تعديل" : "Edit")}</button>
            <button type="button" onClick={() => { setMode("browse"); setSelected(null); selectedElement.current = null; }} className="rounded-lg bg-white/10 px-3 py-2 text-[11px] font-bold">{isArabic ? "تصفح عادي" : "Browse"}</button>
            <button type="button" onClick={() => { setMode("browse"); setSelected(null); onOpen(); }} className="rounded-lg bg-[#0d6241] px-3 py-2 text-[11px] font-bold">{isArabic ? "لوحة القوائم" : "Dashboard"}</button>
          </div>
        </div>
      )}

      {!open && mode === "select" && selected && (
        <div className="recovery-admin-layer fixed top-3 inset-x-3 sm:inset-x-auto sm:end-4 z-[86] w-auto sm:w-[360px] max-h-[78vh] overflow-y-auto rounded-2xl bg-white border border-[#cfe1e2] shadow-2xl p-4 space-y-3" dir={isArabic ? "rtl" : "ltr"}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><p className="text-[10px] text-[#718792]">VISUAL INSPECTOR · {selected.tag}</p><h3 className="font-extrabold text-sm text-[#0c2b3c] truncate">{selected.label || (isArabic ? "عنصر محدد" : "Selected element")}</h3></div>
            <button type="button" onClick={() => { setSelected(null); selectedElement.current = null; }} className="p-1.5 rounded-lg hover:bg-[#eef5f5]"><X className="w-4 h-4" /></button>
          </div>
          {selected.kind === "text" && <label className="block space-y-1"><span className="text-xs font-bold text-[#355260]">{isArabic ? "النص" : "Text"}</span><textarea rows={3} value={draftText} onChange={(e) => setDraftText(e.target.value)} className="w-full rounded-xl border border-[#d3e1e2] p-2.5 text-sm" /></label>}
          {selected.kind === "image" && <div className="space-y-2"><div className="rounded-xl overflow-hidden bg-[#f1f7f7] border border-[#dbe8e9] max-h-36 flex justify-center"><img src={draftImage} alt="Selected image preview" className="max-h-36 object-contain" /></div><input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) compressImage(file); }} className="block w-full text-xs" /><label className="block text-xs font-bold text-[#355260]">{isArabic ? "أو رابط الصورة" : "Or image URL"}<input value={draftImage.startsWith("data:") ? "" : draftImage} onChange={(e) => setDraftImage(e.target.value)} className="mt-1 w-full rounded-lg border border-[#d3e1e2] px-2 py-2 font-mono text-xs" dir="ltr" /></label></div>}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-xs font-bold text-[#355260] inline-flex items-center gap-1"><Palette className="w-3 h-3" />{isArabic ? "لون النص" : "Text color"}</span><input type="color" value={draftColor} onChange={(e) => setDraftColor(e.target.value)} className="w-full h-9 rounded-lg border border-[#d3e1e2]" /></label>
            <label className="space-y-1"><span className="text-xs font-bold text-[#355260] inline-flex items-center gap-1"><Type className="w-3 h-3" />{isArabic ? "نوع الخط" : "Font"}</span><select value={draftFont} onChange={(e) => setDraftFont(e.target.value)} className="w-full h-9 rounded-lg border border-[#d3e1e2] px-1 text-xs">{FONTS.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}</select></label>
            <label className="space-y-1"><span className="text-xs font-bold text-[#355260]">X (px)</span><input type="number" value={draftX} onChange={(e) => setDraftX(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#d3e1e2] p-2 text-sm" /></label>
            <label className="space-y-1"><span className="text-xs font-bold text-[#355260]">Y (px)</span><input type="number" value={draftY} onChange={(e) => setDraftY(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#d3e1e2] p-2 text-sm" /></label>
            <label className="space-y-1 col-span-2"><span className="text-xs font-bold text-[#355260]">{isArabic ? "ترتيب العنصر" : "Element order"}</span><input type="number" value={draftOrder} onChange={(e) => setDraftOrder(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#d3e1e2] p-2 text-sm" /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={saveSelected} className="flex-1 rounded-xl bg-[#0d6241] text-white px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1"><Save className="w-3.5 h-3.5" />{isArabic ? "تطبيق وحفظ" : "Apply & save"}</button>
            <button type="button" onClick={resetSelected} className="rounded-xl bg-[#eef5f5] text-[#355260] px-3 py-2.5 text-xs font-bold"><RotateCcw className="w-3.5 h-3.5 inline" /> {isArabic ? "إعادة" : "Reset"}</button>
          </div>
        </div>
      )}
    </>
  );
}
