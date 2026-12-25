import React, { useMemo, useState } from "react";
import { ImagePlus, Palette, Search, Settings2, Type, Trash2, Upload } from "lucide-react";
import { HERO_BANNER_IMAGE, UI_COPY } from "../data/platformData";
import type { Language, LocalizedText } from "../types";

export type AdminInterfaceCopy = typeof UI_COPY;

export interface AdminSiteConfig {
  brandName: string;
  shortCode: string;
  tagline: LocalizedText;
  heroImage: string;
  theme: {
    ink: string;
    muted: string;
    subtle: string;
    gold: string;
    onDark: string;
    primary: string;
  };
  homeSections: Array<{ id: string; label: LocalizedText; enabled: boolean }>;
}

export interface AdminMediaAsset {
  id: string;
  name: string;
  src: string;
}

export const DEFAULT_ADMIN_SITE_CONFIG: AdminSiteConfig = {
  brandName: "Recovery DZ",
  shortCode: "RDZ",
  tagline: structuredClone(UI_COPY.brandTagline),
  heroImage: HERO_BANNER_IMAGE,
  theme: {
    ink: "#0C2B3C",
    muted: "#4B6472",
    subtle: "#78909A",
    gold: "#C89B3C",
    onDark: "#FFFFFF",
    primary: "#0D6241",
  },
  homeSections: [
    { id: "hero", label: { ar: "الواجهة الرئيسية", fr: "Bannière principale", en: "Hero banner" }, enabled: true },
    { id: "dashboard", label: { ar: "ملخص لوحة التعافي", fr: "Résumé du parcours", en: "Recovery overview" }, enabled: true },
    { id: "features", label: { ar: "بطاقات الخدمات والمراكز", fr: "Services et centres", en: "Services and centers" }, enabled: true },
  ],
};

function isSafeMediaSource(source: string): boolean {
  return source.startsWith("https://") || source.startsWith("http://")
    || source.startsWith("data:image/png;base64,")
    || source.startsWith("data:image/jpeg;base64,")
    || source.startsWith("data:image/webp;base64,");
}

function isSafeSiteImageSource(source: string): boolean {
  if (isSafeMediaSource(source)) return true;
  const base = import.meta.env.BASE_URL || "/";
  return source.startsWith(base + "src/assets/images/") && !source.includes("..");
}

function isLocalized(value: unknown): value is LocalizedText {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
    && typeof (value as LocalizedText).ar === "string"
    && typeof (value as LocalizedText).fr === "string"
    && typeof (value as LocalizedText).en === "string";
}

function flattenLocalized(value: unknown, path: string[] = []): Array<{ path: string[]; value: LocalizedText }> {
  if (!value || typeof value !== "object") return [];
  if (isLocalized(value)) return [{ path, value }];
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => flattenLocalized(child, [...path, String(index)]));
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenLocalized(child, [...path, key])
  );
}


export function isValidAdminSiteConfig(value: unknown): value is AdminSiteConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as AdminSiteConfig;
  const hex = (color: unknown) => typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color);
  return typeof item.brandName === "string" && item.brandName.length <= 80
    && typeof item.shortCode === "string" && item.shortCode.length <= 16
    && isLocalized(item.tagline)
    && typeof item.heroImage === "string" && item.heroImage.length <= 280000
    && (item.heroImage === "" || isSafeSiteImageSource(item.heroImage))
    && Boolean(item.theme) && hex(item.theme.ink) && hex(item.theme.muted)
    && hex(item.theme.subtle) && hex(item.theme.gold) && hex(item.theme.onDark) && hex(item.theme.primary)
    && Array.isArray(item.homeSections) && item.homeSections.length <= 20
    && item.homeSections.every((section) => section && typeof section.id === "string"
      && section.id.length <= 60 && isLocalized(section.label) && typeof section.enabled === "boolean")
    && new Set(item.homeSections.map((section) => section.id)).size === item.homeSections.length;
}

export function isValidAdminMediaAssets(value: unknown): value is AdminMediaAsset[] {
  if (!Array.isArray(value) || value.length > 100) return false;
  const ids = value.map((asset) => asset && typeof asset === "object" ? (asset as AdminMediaAsset).id : null);
  return ids.every((id) => typeof id === "string" && id.length > 0 && id.length <= 100)
    && new Set(ids).size === ids.length
    && value.every((asset) => {
      if (!asset || typeof asset !== "object") return false;
      const item = asset as AdminMediaAsset;
      return typeof item.name === "string" && item.name.length <= 120
        && typeof item.src === "string" && item.src.length <= 280000
        && isSafeMediaSource(item.src);
    });
}

export function isValidAdminInterfaceCopy(value: unknown): value is AdminInterfaceCopy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = flattenLocalized(value).map((row) => row.path.join(".")).sort();
  const expected = flattenLocalized(UI_COPY).map((row) => row.path.join(".")).sort();
  return actual.length === expected.length && actual.every((path, index) => path === expected[index]);
}

function setNestedValue<T>(source: T, path: string[], value: unknown): T {
  const clone = structuredClone(source) as Record<string, unknown>;
  let cursor = clone;
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index];
    const next = cursor[key];
    if (!next || typeof next !== "object") return source;
    cursor[key] = structuredClone(next);
    cursor = cursor[key] as Record<string, unknown>;
  }
  cursor[path[path.length - 1]] = value;
  return clone as T;
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("الملف المحدد ليس صورة."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذرت قراءة الصورة."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("صيغة الصورة غير مدعومة."));
      image.onload = () => {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("تعذر تجهيز الصورة."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const type = file.type === "image/png" ? "image/png" : "image/jpeg";
        const result = type === "image/png" ? canvas.toDataURL(type) : canvas.toDataURL(type, 0.78);
        if (result.length > 280000) {
          reject(new Error("حجم الصورة بعد الضغط ما زال كبيراً. استخدم صورة أصغر أو رابطاً خارجياً."));
          return;
        }
        resolve(result);
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function AdminControlStudio({
  language,
  view,
  siteConfig,
  onSiteConfigChange,
  interfaceCopy,
  onInterfaceCopyChange,
  mediaAssets,
  onMediaAssetsChange,
}: {
  language: Language;
  view: "settings" | "interface" | "media";
  siteConfig: AdminSiteConfig;
  onSiteConfigChange: (value: AdminSiteConfig) => void;
  interfaceCopy: AdminInterfaceCopy;
  onInterfaceCopyChange: (value: AdminInterfaceCopy) => void;
  mediaAssets: AdminMediaAsset[];
  onMediaAssetsChange: (value: AdminMediaAsset[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [assetUrl, setAssetUrl] = useState("");
  const [assetName, setAssetName] = useState("");
  const [notice, setNotice] = useState("");
  const isArabic = language === "ar";
  const translations = useMemo(() => flattenLocalized(interfaceCopy), [interfaceCopy]);
  const filteredTranslations = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    const rows = translations.map((row) => ({
      ...row,
      key: row.path.join("."),
    }));
    return (term ? rows.filter((row) =>
      row.key.toLocaleLowerCase().includes(term)
      || row.value.ar.toLocaleLowerCase().includes(term)
      || row.value.fr.toLocaleLowerCase().includes(term)
      || row.value.en.toLocaleLowerCase().includes(term)
    ) : rows).slice(0, 80);
  }, [query, translations]);

  const updateTranslation = (path: string[], locale: keyof LocalizedText, nextValue: string) => {
    const row = translations.find((item) => item.path.join(".") === path.join("."));
    if (!row) return;
    onInterfaceCopyChange(setNestedValue(interfaceCopy, path, { ...row.value, [locale]: nextValue.slice(0, 5000) }));
  };

  const updateTheme = (key: keyof AdminSiteConfig["theme"], value: string) => {
    onSiteConfigChange({ ...siteConfig, theme: { ...siteConfig.theme, [key]: value } });
  };

  const addAsset = (src: string, name: string) => {
    if (!isSafeMediaSource(src)) {
      setNotice("أدخل رابط صورة HTTP/HTTPS صالحاً أو ارفع صورة من جهازك.");
      return;
    }
    if (mediaAssets.length >= 100) {
      setNotice("وصلت مكتبة الوسائط إلى الحد الأقصى وهو 100 صورة.");
      return;
    }
    if (src.length > 280000) {
      setNotice("حجم الصورة يتجاوز الحد المسموح لمكتبة الوسائط.");
      return;
    }
    const currentSize = mediaAssets.reduce((total, asset) => total + asset.src.length, 0);
    if (currentSize + src.length > 420000) {
      setNotice("مكتبة الوسائط وصلت إلى حد الحجم الآمن للمزامنة. استخدم روابط صور خارجية أو أزل ملفات كبيرة.");
      return;
    }
    const id = "media_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    onMediaAssetsChange([...mediaAssets, { id, name: (name.trim() || "صورة جديدة").slice(0, 120), src }]);
    setAssetUrl("");
    setAssetName("");
    setNotice("أضيفت الصورة إلى مكتبة الوسائط. ستُحفظ مع مسودة المنصة.");
  };

  const moveSection = (index: number, delta: number) => {
    const next = [...siteConfig.homeSections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onSiteConfigChange({ ...siteConfig, homeSections: next });
  };

  return (
    <div className="space-y-5">
      {view === "settings" && <>
      <section className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#0d6241]">
          <Settings2 className="h-5 w-5" />
          <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "هوية المنصة والواجهة الرئيسية" : "Platform identity and homepage"}</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-bold text-[#355260]">
            {isArabic ? "اسم المنصة" : "Platform name"}
            <input value={siteConfig.brandName} onChange={(e) => onSiteConfigChange({ ...siteConfig, brandName: e.target.value.slice(0, 80) })} className="w-full rounded-xl border border-[#ccdcde] px-3 py-2.5 text-sm" />
          </label>
          <label className="space-y-1 text-xs font-bold text-[#355260]">
            {isArabic ? "الرمز المختصر" : "Short code"}
            <input value={siteConfig.shortCode} onChange={(e) => onSiteConfigChange({ ...siteConfig, shortCode: e.target.value.slice(0, 16) })} className="w-full rounded-xl border border-[#ccdcde] px-3 py-2.5 text-sm" dir="ltr" />
          </label>
          {(["ar", "fr", "en"] as const).map((locale) => (
            <label key={locale} className="space-y-1 text-xs font-bold text-[#355260]">
              {isArabic ? "الشعار النصي" : "Tagline"} · {locale.toUpperCase()}
              <input value={siteConfig.tagline[locale]} onChange={(e) => onSiteConfigChange({ ...siteConfig, tagline: { ...siteConfig.tagline, [locale]: e.target.value.slice(0, 240) } })} className="w-full rounded-xl border border-[#ccdcde] px-3 py-2.5 text-sm" />
            </label>
          ))}
        </div>
        <label className="block space-y-1 text-xs font-bold text-[#355260]">
          {isArabic ? "رابط صورة الواجهة الرئيسية" : "Homepage hero image URL"}
          <input value={siteConfig.heroImage} readOnly placeholder="https://..." dir="ltr" className="w-full rounded-xl border border-[#ccdcde] bg-[#f7fbfc] px-3 py-2.5 text-sm font-mono" />
          <p className="text-[11px] text-[#78909a]">{isArabic ? "لتغيير الصورة، أضف رابطها أو ارفعها من تبويب مكتبة الوسائط ثم اختر تعيين صورة الواجهة." : "To change this image, add or upload it in Media Library and choose Set as hero."}</p>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {siteConfig.heroImage && <img src={siteConfig.heroImage} alt="Hero preview" className="h-20 w-36 rounded-xl border border-[#dbe8e9] object-cover" />}
          <p className="text-xs text-[#607782]">{isArabic ? "تظهر التغييرات بعد حفظ المسودة ثم نشرها." : "Changes appear publicly after the draft is saved and published."}</p>
        </div>
      </section>

</>}
      {view === "interface" && <>
      <section className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#0d6241]">
          <Palette className="h-5 w-5" />
          <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "لوحة ألوان الهوية" : "Brand color palette"}</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {([
            ["ink", "النص الرئيسي"],
            ["muted", "النص الثانوي"],
            ["subtle", "النص الخافت"],
            ["gold", "اللون الذهبي"],
            ["onDark", "النص فوق الداكن"],
            ["primary", "اللون الأساسي"],
          ] as Array<[keyof AdminSiteConfig["theme"], string]>).map(([key, label]) => (
            <label key={key} className="rounded-xl border border-[#e0ebec] p-3 space-y-2 text-xs font-bold text-[#355260]">
              <span>{label}</span>
              <div className="flex items-center gap-2">
                <input type="color" value={siteConfig.theme[key]} onChange={(e) => updateTheme(key, e.target.value)} className="h-9 w-12 rounded border border-[#ccdcde]" />
                <span className="min-w-0 flex-1 font-mono text-xs" dir="ltr">{siteConfig.theme[key]}</span>
              </div>
            </label>
          ))}
        </div>
        <button type="button" onClick={() => onSiteConfigChange({ ...siteConfig, theme: { ...DEFAULT_ADMIN_SITE_CONFIG.theme } })} className="rounded-xl bg-[#eef5f5] px-4 py-2 text-xs font-bold text-[#355260]">
          {isArabic ? "إعادة الألوان الأصلية" : "Reset original colors"}
        </button>
      </section>

</>}
      {view === "media" && <>
      <section className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#0d6241]">
          <Settings2 className="h-5 w-5" />
          <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "ترتيب أقسام الصفحة الرئيسية" : "Homepage section order"}</h3>
        </div>
        {siteConfig.homeSections.map((section, index) => (
          <div key={section.id} className="flex items-center gap-2 rounded-xl border border-[#e0ebec] p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#0c2b3c]">{section.label[language]}</p>
              <p className="text-[11px] text-[#78909a]">{section.id}</p>
            </div>
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" checked={section.enabled} onChange={(e) => onSiteConfigChange({ ...siteConfig, homeSections: siteConfig.homeSections.map((item) => item.id === section.id ? { ...item, enabled: e.target.checked } : item) })} />
              {isArabic ? "ظاهر" : "Visible"}
            </label>
            <button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)} className="rounded-lg bg-[#eef5f5] px-2 py-1 text-xs disabled:opacity-30">↑</button>
            <button type="button" disabled={index === siteConfig.homeSections.length - 1} onClick={() => moveSection(index, 1)} className="rounded-lg bg-[#eef5f5] px-2 py-1 text-xs disabled:opacity-30">↓</button>
          </div>
        ))}
        <button type="button" onClick={() => onSiteConfigChange({ ...siteConfig, homeSections: structuredClone(DEFAULT_ADMIN_SITE_CONFIG.homeSections) })} className="rounded-xl bg-[#eef5f5] px-4 py-2 text-xs font-bold text-[#355260]">
          {isArabic ? "الترتيب الافتراضي" : "Default order"}
        </button>
        <p className="text-[11px] text-[#78909a]">{isArabic ? "يُطبّق ترتيب الأقسام وإظهارها أو إخفاؤها على الصفحة الرئيسية مباشرة بعد حفظ المسودة ونشرها." : "Section order and visibility are applied to the homepage after the CMS draft is published."}</p>
      </section>

      <section className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#0d6241]">
          <Type className="h-5 w-5" />
          <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "كافة نصوص المنصة" : "All interface text"}</h3>
        </div>
        <label className="relative block">
          <Search className="absolute start-3 top-3 h-4 w-4 text-[#78909a]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={isArabic ? "ابحث في النصوص العربية والفرنسية والإنجليزية..." : "Search all interface languages..."} className="w-full rounded-xl border border-[#ccdcde] py-2.5 ps-9 pe-3 text-sm" />
        </label>
        <p className="text-xs text-[#78909a]">{filteredTranslations.length} / {translations.length} {isArabic ? "نصاً" : "strings"}{!query && translations.length > 80 ? (isArabic ? " — أول 80 نتيجة" : " — first 80 results") : ""}</p>
        <div className="space-y-3">
          {filteredTranslations.map((row) => (
            <div key={row.key} className="rounded-xl border border-[#e0ebec] p-3 space-y-2">
              <p className="text-[11px] font-bold text-[#0d6241]" dir="ltr">{row.key}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(["ar", "fr", "en"] as const).map((locale) => (
                  <label key={locale} className="space-y-1 text-[10px] font-bold text-[#607782]">
                    {locale.toUpperCase()}
                    <textarea rows={2} value={row.value[locale]} onChange={(e) => updateTranslation(row.path, locale, e.target.value)} className="w-full rounded-lg border border-[#ccdcde] p-2 text-xs font-normal" />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#dbe8e9] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#0d6241]">
          <ImagePlus className="h-5 w-5" />
          <h3 className="font-extrabold text-[#0c2b3c]">{isArabic ? "مكتبة الوسائط" : "Media library"}</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-bold text-[#355260]">
            {isArabic ? "اسم الصورة" : "Asset name"}
            <input value={assetName} onChange={(e) => setAssetName(e.target.value)} className="w-full rounded-xl border border-[#ccdcde] px-3 py-2.5 text-sm" />
          </label>
          <label className="space-y-1 text-xs font-bold text-[#355260]">
            {isArabic ? "رابط صورة خارجي" : "External image URL"}
            <input value={assetUrl} onChange={(e) => setAssetUrl(e.target.value)} dir="ltr" placeholder="https://..." className="w-full rounded-xl border border-[#ccdcde] px-3 py-2.5 text-sm font-mono" />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => addAsset(assetUrl, assetName)} className="rounded-xl bg-[#0d6241] px-4 py-2.5 text-xs font-bold text-white"> {isArabic ? "إضافة الرابط" : "Add URL"} </button>
          <label className="cursor-pointer rounded-xl bg-[#eef5f5] px-4 py-2.5 text-xs font-bold text-[#355260] inline-flex items-center gap-2">
            <Upload className="h-4 w-4" />{isArabic ? "رفع صورة مضغوطة" : "Upload compressed image"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void compressImage(file).then((src) => addAsset(src, assetName || file.name)).catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Image upload failed."));
              e.currentTarget.value = "";
            }} />
          </label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {mediaAssets.map((asset) => (
            <div key={asset.id} className="overflow-hidden rounded-xl border border-[#dbe8e9] bg-[#f7fbfc]">
              <img src={asset.src} alt={asset.name} className="h-28 w-full object-cover" />
              <div className="p-2 space-y-2">
                <p className="truncate text-xs font-bold text-[#355260]">{asset.name}</p>
                <button type="button" onClick={() => onSiteConfigChange({ ...siteConfig, heroImage: asset.src })} className="w-full rounded-lg bg-[#e6f4ec] px-2 py-1.5 text-[11px] font-bold text-[#0d6241]">{isArabic ? "تعيين صورة الواجهة" : "Set as hero"}</button>
                <button type="button" onClick={() => onMediaAssetsChange(mediaAssets.filter((item) => item.id !== asset.id))} className="w-full rounded-lg bg-red-50 px-2 py-1.5 text-[11px] font-bold text-red-700"><Trash2 className="inline h-3 w-3" /> {isArabic ? "حذف من المكتبة" : "Remove from library"}</button>
              </div>
            </div>
          ))}
        </div>
        {mediaAssets.length === 0 && <p className="rounded-xl bg-[#f7fbfc] p-4 text-xs text-[#78909a]">{isArabic ? "لا توجد صور مضافة بعد." : "No media assets added yet."}</p>}
      </section>
</>}
      {notice && <p role="status" className="rounded-xl bg-[#eef5f5] p-3 text-xs font-semibold text-[#355260]">{notice}</p>}
    </div>
  );
}
