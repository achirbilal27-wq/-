import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Palette,
  RotateCcw,
  Type,
  Upload,
} from "lucide-react";
import { Language } from "../types";
import { SVG_STUDIO_TEMPLATES, t } from "../data/platformData";

interface ParsedLayer {
  id: string;
  name: string;
  visible: boolean;
  fillColor: string;
  strokeColor: string;
  hasStroke: boolean;
  texts: { index: number; content: string }[];
  innerMarkup: string;
}

const SVG_NS = "http://www.w3.org/2000/svg";

const PALETTE_SWATCHES = [
  "#095234",
  "#0D6241",
  "#17904B",
  "#41B872",
  "#DCEFE5",
  "#E6F4E9",
  "#0C2B3C",
  "#4B6472",
  "#1472C8",
  "#46429E",
  "#FFFFFF",
];

const ALLOWED_SVG_TAGS = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "clippath",
]);

const ALLOWED_SVG_ATTRS = new Set([
  "xmlns",
  "id",
  "data-layer-name",
  "viewbox",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "rx",
  "ry",
  "cx",
  "cy",
  "r",
  "d",
  "points",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-opacity",
  "opacity",
  "transform",
  "display",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "offset",
  "stop-color",
  "stop-opacity",
  "clip-path",
  "preserveaspectratio",
]);

const CANONICAL_ATTR_NAMES: Record<string, string> = {
  viewbox: "viewBox",
  preserveaspectratio: "preserveAspectRatio",
};

function isSafeAttrValue(value: string): boolean {
  const normalized = value.toLowerCase().trim();
  if (normalized.includes("javascript:") || normalized.includes("data:")) {
    return false;
  }
  if (normalized.includes("url(") && !/^url\(#[a-zA-Z0-9_-]+\)$/.test(normalized)) {
    return false;
  }
  return true;
}

function cloneSafeNode(node: Node, targetDoc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return targetDoc.createTextNode(node.textContent || "");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }
  const el = node as Element;
  const tagLower = el.tagName.toLowerCase();
  if (!ALLOWED_SVG_TAGS.has(tagLower)) {
    return null;
  }

  const cleanTag =
    tagLower === "lineargradient"
      ? "linearGradient"
      : tagLower === "radialgradient"
      ? "radialGradient"
      : tagLower === "clippath"
      ? "clipPath"
      : tagLower;

  const cleanEl = targetDoc.createElementNS(SVG_NS, cleanTag);

  for (const attr of Array.from(el.attributes)) {
    const attrLower = attr.name.toLowerCase();
    if (attrLower.startsWith("on") || !ALLOWED_SVG_ATTRS.has(attrLower)) {
      continue;
    }
    if (!isSafeAttrValue(attr.value)) {
      continue;
    }
    const attrName = CANONICAL_ATTR_NAMES[attrLower] || attr.name;
    cleanEl.setAttribute(attrName, attr.value);
  }

  for (const child of Array.from(el.childNodes)) {
    const safeChild = cloneSafeNode(child, targetDoc);
    if (safeChild) {
      cleanEl.appendChild(safeChild);
    }
  }

  return cleanEl;
}

function createSanitizedSvgElement(raw: string): SVGSVGElement | null {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(raw, "image/svg+xml");
  const root = parsed.querySelector("svg");
  if (!root || parsed.querySelector("parsererror")) {
    return null;
  }
  const safeDoc = document.implementation.createDocument(SVG_NS, "svg", null);
  const safeRoot = cloneSafeNode(root, safeDoc);
  if (!safeRoot || !(safeRoot instanceof Element)) {
    return null;
  }
  safeRoot.setAttribute("xmlns", SVG_NS);
  return safeRoot as SVGSVGElement;
}

function serializeSanitizedSvg(raw: string): string {
  const safeRoot = createSanitizedSvgElement(raw);
  if (!safeRoot) return "";
  return new XMLSerializer().serializeToString(safeRoot);
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function parseSvgDocument(rawSvg: string): {
  viewBox: string;
  width: string;
  height: string;
  layers: ParsedLayer[];
} {
  const svgEl = createSanitizedSvgElement(rawSvg);
  if (!svgEl) {
    return { viewBox: "0 0 640 260", width: "640", height: "260", layers: [] };
  }

  const viewBox = svgEl.getAttribute("viewBox") || "0 0 640 260";
  const width = svgEl.getAttribute("width") || "640";
  const height = svgEl.getAttribute("height") || "260";

  const directGroups = Array.from(svgEl.children).filter(
    (el) => el.tagName.toLowerCase() === "g"
  );

  const serializer = new XMLSerializer();

  const layerElements =
    directGroups.length > 0
      ? directGroups
      : [
          (() => {
            const wrapper = svgEl.ownerDocument.createElementNS(SVG_NS, "g");
            wrapper.setAttribute("id", "layer-main");
            wrapper.setAttribute("data-layer-name", "Layer 1");
            Array.from(svgEl.childNodes).forEach((n) =>
              wrapper.appendChild(n.cloneNode(true))
            );
            return wrapper;
          })(),
        ];

  const layers: ParsedLayer[] = layerElements.map((group, idx) => {
    const id = group.getAttribute("id") || `layer-${idx + 1}`;
    const name = group.getAttribute("data-layer-name") || id;
    const styleDisplay = group.getAttribute("display");
    const visible = styleDisplay !== "none";

    const firstShape = group.querySelector("path, rect, circle, ellipse, polygon, text");
    const rawFill = firstShape?.getAttribute("fill") || "#17904B";
    const fillColor = /^#[0-9a-fA-F]{6}$/.test(rawFill) ? rawFill : "#17904B";

    const rawStroke = firstShape?.getAttribute("stroke") || "";
    const hasStroke = /^#[0-9a-fA-F]{6}$/.test(rawStroke);
    const strokeColor = hasStroke ? rawStroke : "#095234";

    const texts = Array.from(group.querySelectorAll("text")).map((txt, tIdx) => ({
      index: tIdx,
      content: txt.textContent || "",
    }));

    const innerMarkup = Array.from(group.childNodes)
      .map((child) => serializer.serializeToString(child))
      .join("");

    return {
      id,
      name,
      visible,
      fillColor,
      strokeColor,
      hasStroke,
      texts,
      innerMarkup,
    };
  });

  return { viewBox, width, height, layers };
}

function rebuildSvg(
  viewBox: string,
  width: string,
  height: string,
  layers: ParsedLayer[]
): string {
  const groupsXml = layers
    .map((layer) => {
      const displayAttr = layer.visible ? "" : ' display="none"';
      return `  <g id="${escapeXmlAttr(layer.id)}" data-layer-name="${escapeXmlAttr(layer.name)}"${displayAttr}>${layer.innerMarkup}</g>`;
    })
    .join("\n");

  const combined = `<svg xmlns="${SVG_NS}" viewBox="${escapeXmlAttr(viewBox)}" width="${escapeXmlAttr(width)}" height="${escapeXmlAttr(height)}">\n${groupsXml}\n</svg>`;
  return serializeSanitizedSvg(combined);
}

function updateLayerInnerColors(
  innerMarkup: string,
  mode: "fill" | "stroke",
  color: string
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(
    `<svg xmlns="${SVG_NS}"><g>${innerMarkup}</g></svg>`,
    "image/svg+xml"
  );
  const g = doc.querySelector("g");
  if (!g) return innerMarkup;
  const targets = g.querySelectorAll("path, rect, circle, ellipse, polygon, text");
  targets.forEach((el) => {
    const current = el.getAttribute(mode);
    if (mode === "fill") {
      if (current !== "none") {
        el.setAttribute("fill", color);
      }
    } else if (current && current !== "none") {
      el.setAttribute("stroke", color);
    }
  });
  const serializer = new XMLSerializer();
  return Array.from(g.childNodes)
    .map((child) => serializer.serializeToString(child))
    .join("");
}

function updateLayerInnerText(
  innerMarkup: string,
  textIndex: number,
  newValue: string
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(
    `<svg xmlns="${SVG_NS}"><g>${innerMarkup}</g></svg>`,
    "image/svg+xml"
  );
  const g = doc.querySelector("g");
  if (!g) return innerMarkup;
  const textNodes = g.querySelectorAll("text");
  if (textNodes[textIndex]) {
    textNodes[textIndex].textContent = newValue;
  }
  const serializer = new XMLSerializer();
  return Array.from(g.childNodes)
    .map((child) => serializer.serializeToString(child))
    .join("");
}

export function EditableSvgStudio({ language }: { language: Language }) {
  const [activeTemplateId, setActiveTemplateId] = useState(SVG_STUDIO_TEMPLATES[0].id);
  const [viewBox, setViewBox] = useState("0 0 640 260");
  const [dimensions, setDimensions] = useState({ width: "640", height: "260" });
  const [layers, setLayers] = useState<ParsedLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string>("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const loadSvgString = (raw: string) => {
    const parsed = parseSvgDocument(raw);
    setViewBox(parsed.viewBox);
    setDimensions({ width: parsed.width, height: parsed.height });
    setLayers(parsed.layers);
    setSelectedLayerId(parsed.layers[0]?.id || "");
    setUploadError(null);
  };

  useEffect(() => {
    const tpl =
      SVG_STUDIO_TEMPLATES.find((item) => item.id === activeTemplateId) ||
      SVG_STUDIO_TEMPLATES[0];
    loadSvgString(tpl.svg);
  }, [activeTemplateId]);

  const sanitizedPreviewSvg = useMemo(
    () => rebuildSvg(viewBox, dimensions.width, dimensions.height, layers),
    [viewBox, dimensions, layers]
  );

  // Mount the allowlist-sanitized SVG element via DOM APIs (no raw innerHTML injection).
  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return;
    if (!sanitizedPreviewSvg) {
      container.replaceChildren();
      return;
    }
    const safeSvg = createSanitizedSvgElement(sanitizedPreviewSvg);
    if (!safeSvg) {
      container.replaceChildren();
      return;
    }
    const imported = document.importNode(safeSvg, true);
    container.replaceChildren(imported);
  }, [sanitizedPreviewSvg]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || null;

  const toggleVisibility = (id: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l))
    );
  };

  const moveLayer = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= layers.length) return;
    setLayers((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleColorChange = (layerId: string, mode: "fill" | "stroke", color: string) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== layerId) return l;
        return {
          ...l,
          fillColor: mode === "fill" ? color : l.fillColor,
          strokeColor: mode === "stroke" ? color : l.strokeColor,
          innerMarkup: updateLayerInnerColors(l.innerMarkup, mode, color),
        };
      })
    );
  };

  const handleTextChange = (layerId: string, textIndex: number, value: string) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== layerId) return l;
        return {
          ...l,
          texts: l.texts.map((item) =>
            item.index === textIndex ? { ...item, content: value } : item
          ),
          innerMarkup: updateLayerInnerText(l.innerMarkup, textIndex, value),
        };
      })
    );
  };

  const handleReset = () => {
    const tpl =
      SVG_STUDIO_TEMPLATES.find((item) => item.id === activeTemplateId) ||
      SVG_STUDIO_TEMPLATES[0];
    loadSvgString(tpl.svg);
  };

  const handleDownload = () => {
    const blob = new Blob([sanitizedPreviewSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `recovery-dz-${activeTemplateId}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleUploadSvg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".svg") && file.type !== "image/svg+xml") {
      setUploadError(
        language === "ar"
          ? "يرجى اختيار ملف بصيغة SVG صالحة."
          : language === "fr"
          ? "Veuillez sélectionner un fichier SVG valide."
          : "Please select a valid .svg file."
      );
      return;
    }
    const text = await file.text();
    const parsed = parseSvgDocument(text);
    if (parsed.layers.length === 0) {
      setUploadError(
        language === "ar"
          ? "تعذّر قراءة طبقات هذا الملف."
          : language === "fr"
          ? "Impossible de lire les calques de ce fichier."
          : "Could not read vector layers from this file."
      );
      return;
    }
    loadSvgString(text);
    e.target.value = "";
  };

  return (
    <div className="space-y-5 animate-gentle-in">
      {/* Header panel */}
      <div className="surface-card rounded-[20px] p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 text-[#095234] font-bold text-xl">
            <Layers className="w-5 h-5" />
            <h1>
              {language === "ar"
                ? "محرر الطبقات الرسومية (SVG)"
                : language === "fr"
                ? "Atelier de calques vectoriels (SVG)"
                : "Editable Vector Layer Studio (SVG)"}
            </h1>
          </div>
          <p className="text-sm text-[#4B6472] mt-1">
            {language === "ar"
              ? "عدّل طبقات الرسوم والنصوص والألوان مباشرة داخل المتصفح وصدّر ملف SVG جاهز للاستخدام."
              : language === "fr"
              ? "Modifiez les calques, textes et couleurs directement dans le navigateur et exportez en SVG."
              : "Toggle, reorder, recolor, edit text copy, and export clean sanitized SVG graphics right in your browser."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,image/svg+xml"
            className="hidden"
            onChange={handleUploadSvg}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#EEF5F6] text-[#0C2B3C] hover:bg-[#DFECEF] border border-[#D4E2E4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {language === "ar" ? "استيراد SVG" : language === "fr" ? "Importer SVG" : "Import SVG"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-white text-[#4B6472] hover:text-[#0C2B3C] border border-[#D4E2E4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            {language === "ar" ? "إعادة تعيين" : language === "fr" ? "Réinitialiser" : "Reset"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#17904B] hover:bg-[#12783E] text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {language === "ar" ? "تصدير .svg" : language === "fr" ? "Exporter .svg" : "Export .svg"}
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {SVG_STUDIO_TEMPLATES.map((tpl) => {
          const isActive = tpl.id === activeTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setActiveTemplateId(tpl.id)}
              className={`text-start p-4 rounded-2xl border transition-all cursor-pointer ${
                isActive
                  ? "bg-[#E6F4EC] border-[#17904B] shadow-sm"
                  : "bg-white border-[#DCE8E7] hover:border-[#A8CFC0]"
              }`}
            >
              <div className="font-bold text-[#0C2B3C] text-sm">{t(tpl.title, language)}</div>
              <div className="text-xs text-[#4B6472] mt-0.5">{t(tpl.subtitle, language)}</div>
            </button>
          );
        })}
      </div>

      {uploadError && (
        <div className="rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] px-4 py-3 text-sm text-[#9B2C2C]">
          {uploadError}
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Live Preview Canvas */}
        <div className="lg:col-span-7 surface-card rounded-[20px] p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-[#0C2B3C]">
              {language === "ar" ? "معاينة مباشرة" : language === "fr" ? "Aperçu en direct" : "Live Preview"}
            </span>
            <span className="text-xs text-[#4B6472] tabular-nums">
              {dimensions.width} × {dimensions.height} · {layers.filter((l) => l.visible).length}/{layers.length}
            </span>
          </div>
          <div
            className="rounded-2xl border border-[#DCE8E7] p-6 flex items-center justify-center min-h-[290px]"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #F3F8F8 25%, transparent 25%), linear-gradient(-45deg, #F3F8F8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #F3F8F8 75%), linear-gradient(-45deg, transparent 75%, #F3F8F8 75%)",
              backgroundSize: "20px 20px",
              backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
              backgroundColor: "#FFFFFF",
            }}
          >
            <div
              ref={previewContainerRef}
              className="w-full max-w-[600px] [&>svg]:w-full [&>svg]:h-auto [&>svg]:drop-shadow-sm"
            />
          </div>
        </div>

        {/* Layers & Inspector */}
        <div className="lg:col-span-5 space-y-4">
          {/* Layer List */}
          <div className="surface-card rounded-[20px] overflow-hidden">
            <div className="bg-[#0D6241] text-white px-5 py-3 flex items-center gap-2 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>
                {language === "ar" ? "الطبقات" : language === "fr" ? "Calques" : "Layers"}
              </span>
            </div>
            <div className="p-3 space-y-2">
              {layers.map((layer, index) => {
                const isSelected = layer.id === selectedLayerId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#E6F4EC] border-[#17904B]"
                        : "bg-[#F8FCFD] border-[#E1ECEB] hover:bg-[#EFF7F5]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-4 h-4 rounded-md border border-black/10 shrink-0"
                        style={{ backgroundColor: layer.fillColor }}
                      />
                      <span
                        className={`text-sm font-semibold truncate ${
                          layer.visible ? "text-[#0C2B3C]" : "text-[#8BA0A8] line-through"
                        }`}
                      >
                        {layer.name}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => moveLayer(index, -1)}
                        disabled={index === 0}
                        className="p-1.5 rounded-lg text-[#4B6472] hover:bg-white disabled:opacity-30 cursor-pointer"
                        aria-label="Move layer up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLayer(index, 1)}
                        disabled={index === layers.length - 1}
                        className="p-1.5 rounded-lg text-[#4B6472] hover:bg-white disabled:opacity-30 cursor-pointer"
                        aria-label="Move layer down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(layer.id)}
                        className="p-1.5 rounded-lg text-[#0D6241] hover:bg-white cursor-pointer"
                        aria-label="Toggle layer visibility"
                      >
                        {layer.visible ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-[#8BA0A8]" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Layer Properties */}
          {selectedLayer && (
            <div className="surface-card rounded-[20px] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E3EEED] pb-3">
                <span className="font-bold text-sm text-[#0C2B3C]">{selectedLayer.name}</span>
                <span className="text-xs text-[#4B6472] font-mono">{selectedLayer.id}</span>
              </div>

              {/* Fill color */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4B6472]">
                  <Palette className="w-3.5 h-3.5" />
                  <span>
                    {language === "ar" ? "لون التعبئة" : language === "fr" ? "Couleur de remplissage" : "Fill Color"}
                  </span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="color"
                    value={selectedLayer.fillColor}
                    onChange={(e) =>
                      handleColorChange(selectedLayer.id, "fill", e.target.value)
                    }
                    className="w-8 h-8 rounded-lg border border-[#CEDDDD] cursor-pointer bg-white p-0.5"
                  />
                  {PALETTE_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => handleColorChange(selectedLayer.id, "fill", swatch)}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                        selectedLayer.fillColor.toUpperCase() === swatch
                          ? "ring-2 ring-[#17904B] ring-offset-1 border-white"
                          : "border-black/15"
                      }`}
                      style={{ backgroundColor: swatch }}
                      aria-label={swatch}
                    />
                  ))}
                </div>
              </div>

              {/* Stroke color if present */}
              {selectedLayer.hasStroke && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#4B6472]">
                    {language === "ar" ? "لون الحدود" : language === "fr" ? "Couleur du contour" : "Stroke Color"}
                  </label>
                  <input
                    type="color"
                    value={selectedLayer.strokeColor}
                    onChange={(e) =>
                      handleColorChange(selectedLayer.id, "stroke", e.target.value)
                    }
                    className="w-9 h-8 rounded-lg border border-[#CEDDDD] cursor-pointer bg-white p-0.5"
                  />
                </div>
              )}

              {/* Live text editing */}
              {selectedLayer.texts.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#E3EEED]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4B6472]">
                    <Type className="w-3.5 h-3.5" />
                    <span>
                      {language === "ar" ? "تعديل النصوص" : language === "fr" ? "Textes du calque" : "Layer Text Copy"}
                    </span>
                  </div>
                  {selectedLayer.texts.map((item) => (
                    <input
                      key={item.index}
                      type="text"
                      value={item.content}
                      onChange={(e) =>
                        handleTextChange(selectedLayer.id, item.index, e.target.value)
                      }
                      className="w-full rounded-xl border border-[#D4E2E4] bg-[#F7FBFC] px-3.5 py-2 text-sm text-[#0C2B3C] focus:bg-white transition-colors"
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
