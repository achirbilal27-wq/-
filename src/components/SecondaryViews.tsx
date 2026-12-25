import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Headphones,
  Heart,
  Lock,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  Sprout,
  Users,
  Wind,
} from "lucide-react";
import {
  FAQ_ITEMS,
  INITIAL_PROGRAMS,
  SERVICES_LIST,
  TREATMENT_CENTERS,
  t,
} from "../data/platformData";
import {
  cancelMyAppointment,
  createAppointmentRequest,
  createCalmCard,
  askPlatformAssistant,
  loadMyAppointments,
} from "../lib/apiClient";
import type { AppointmentRecord } from "../lib/apiClient";
import {
  FAQItem,
  Language,
  MoodEntry,
  RecoveryProgram,
  ServiceItem,
  TreatmentCenter,
  UserPreferences,
} from "../types";
import { AlgeriaMapSvg, ProgressRing } from "./BrandAssets";

function ProgramIcon({ id, className }: { id: RecoveryProgram["id"]; className?: string }) {
  if (id === "family") return <Users className={className} />;
  if (id === "relapse") return <ShieldCheck className={className} />;
  if (id === "mental") return <Heart className={className} />;
  return <Sprout className={className} />;
}

/* ==================== PROGRAMS VIEW ==================== */
export function ProgramsView({
  language,
  activeProgramId,
  onSelectProgram,
  completedModules,
  onToggleModule,
  moodEntries,
  onAddMoodEntry,
  programs = INITIAL_PROGRAMS,
}: {
  language: Language;
  activeProgramId: RecoveryProgram["id"];
  onSelectProgram: (id: RecoveryProgram["id"]) => void;
  completedModules: string[];
  onToggleModule: (moduleId: string) => void;
  moodEntries: MoodEntry[];
  onAddMoodEntry: (mood: MoodEntry["mood"], note: string) => void;
  programs?: RecoveryProgram[];
}) {
  const [selectedMood, setSelectedMood] = useState<MoodEntry["mood"]>("hopeful");
  const [moodNote, setMoodNote] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const activeProgram =
    programs.find((p) => p.id === activeProgramId) || programs[0];

  const totalModules = programs.reduce((sum, p) => sum + p.modules.length, 0);
  const validModuleIds = new Set(programs.flatMap((program) => program.modules.map((module) => module.id)));
  const completedModuleCount = completedModules.filter((id) => validModuleIds.has(id)).length;
  const overallPercent = totalModules > 0
    ? Math.min(100, Math.round((completedModuleCount / totalModules) * 100))
    : 0;
  const programDone = activeProgram.modules.filter((m) =>
    completedModules.includes(m.id)
  ).length;
  const programPercent = activeProgram.modules.length > 0
    ? Math.min(100, Math.round((programDone / activeProgram.modules.length) * 100))
    : 0;

  const moodLabels: Record<MoodEntry["mood"], { ar: string; fr: string; en: string }> = {
    calm: { ar: "هادئ", fr: "Calme", en: "Calm" },
    hopeful: { ar: "متفائل", fr: "Optimiste", en: "Hopeful" },
    tired: { ar: "متعب", fr: "Fatigué", en: "Tired" },
    stressed: { ar: "متوتر", fr: "Stressé", en: "Stressed" },
  };

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moodNote.trim()) return;
    onAddMoodEntry(selectedMood, moodNote.trim());
    setMoodNote("");
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-5 animate-gentle-in">
      {/* Program Summary Bar */}
      <div className="surface-card rounded-[20px] p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ProgressRing percentage={overallPercent} size={96} strokeWidth={9} id="prog-view-ring" />
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0C2B3C]">
              {language === "ar"
                ? "برامج التعافي الخاصة بك"
                : language === "fr"
                ? "Vos programmes de rétablissement"
                : "Your Recovery Programs"}
            </h1>
            <p className="text-sm text-[#4B6472] mt-1 tabular-nums">
              {language === "ar"
                ? `تم إتمام ${completedModuleCount} من أصل ${totalModules} محاور تدريبية`
                : language === "fr"
                ? `${completedModuleCount} modules complétés sur ${totalModules}`
                : `${completedModuleCount} of ${totalModules} modules completed`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {programs.map((prog) => {
            const isActive = prog.id === activeProgram.id;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => onSelectProgram(prog.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#17904B] text-white border-[#17904B]"
                    : "bg-[#F8FCFD] text-[#0C2B3C] border-[#DCE8E7] hover:bg-[#EAF5EF]"
                }`}
              >
                <ProgramIcon id={prog.id} className="w-4 h-4" />
                <span>{t(prog.title, language)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Active Program Modules */}
        <div className="lg:col-span-8 surface-card rounded-[20px] overflow-hidden">
          <div
            className="px-6 py-5 border-b"
            style={{ backgroundColor: activeProgram.cardBg, borderColor: activeProgram.borderColor }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl bg-white/85 flex items-center justify-center shrink-0"
                  style={{ color: activeProgram.iconColor }}
                >
                  <ProgramIcon id={activeProgram.id} className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold" style={{ color: activeProgram.accentText }}>
                    {t(activeProgram.title, language)}
                  </h2>
                  <p className="text-sm text-[#355260] mt-0.5 max-w-xl">
                    {t(activeProgram.description, language)}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold tabular-nums text-[#095234] shrink-0">
                {programPercent}%
              </span>
            </div>
            <div className="w-full h-2 bg-white/75 rounded-full mt-4 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${programPercent}%`, backgroundColor: activeProgram.iconColor }}
              />
            </div>
          </div>

          <div className="p-5 divide-y divide-[#E7F0EF]">
            {activeProgram.modules.map((mod, idx) => {
              const isDone = completedModules.includes(mod.id);
              return (
                <div
                  key={mod.id}
                  className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleModule(mod.id)}
                      className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? "bg-[#17904B] border-[#17904B] text-white"
                          : "border-[#AFC4C0] hover:border-[#17904B] bg-white"
                      }`}
                      aria-label={t(mod.title, language)}
                    >
                      {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                    <div>
                      <div
                        className={`font-bold text-[15px] ${
                          isDone ? "text-[#0D6241]" : "text-[#0C2B3C]"
                        }`}
                      >
                        {idx + 1}. {t(mod.title, language)}
                      </div>
                      <p className="text-sm text-[#4B6472] mt-1">{t(mod.description, language)}</p>
                      <div className="flex items-center gap-2 text-xs text-[#647E8B] mt-2">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {mod.durationMinutes}{" "}
                          {language === "ar" ? "دقيقة" : "min"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isDone
                            ? language === "ar"
                              ? "مكتمل"
                              : language === "fr"
                              ? "Complété"
                              : "Completed"
                            : language === "ar"
                            ? "قيد الانتظار"
                            : language === "fr"
                            ? "À faire"
                            : "Pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleModule(mod.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                      isDone
                        ? "bg-[#E6F4EC] text-[#0D6241] hover:bg-[#D4ECDF]"
                        : "bg-[#17904B] text-white hover:bg-[#12783E]"
                    }`}
                  >
                    {isDone
                      ? language === "ar"
                        ? "إلغاء الإتمام"
                        : language === "fr"
                        ? "Marquer non fait"
                        : "Mark pending"
                      : language === "ar"
                      ? "تحديد كمكتمل"
                      : language === "fr"
                      ? "Valider"
                      : "Complete"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Reflection Journal */}
        <div className="lg:col-span-4 surface-card rounded-[20px] overflow-hidden">
          <div className="bg-[#0D6241] text-white px-5 py-3.5 flex items-center gap-2 font-bold text-sm">
            <BookOpen className="w-4 h-4" />
            <span>
              {language === "ar"
                ? "مفكرة الشعور اليومي"
                : language === "fr"
                ? "Journal de ressenti"
                : "Daily Check-In Journal"}
            </span>
          </div>
          <form onSubmit={handleSaveMood} className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["hopeful", "calm", "tired", "stressed"] as MoodEntry["mood"][]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMood(m)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedMood === m
                      ? "bg-[#E6F4EC] text-[#0D6241] border-[#17904B]"
                      : "bg-[#F8FCFD] text-[#4B6472] border-[#DCE8E7] hover:bg-[#F1F8F5]"
                  }`}
                >
                  {t(moodLabels[m], language)}
                </button>
              ))}
            </div>
            <textarea
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              rows={3}
              placeholder={
                language === "ar"
                  ? "اكتب ملاحظة قصيرة عن يومك أو ما ساعدك اليوم..."
                  : language === "fr"
                  ? "Notez brièvement votre journée..."
                  : "Write a short reflection on your day..."
              }
              className="w-full rounded-xl border border-[#D4E2E4] bg-[#F7FBFC] px-3.5 py-2.5 text-sm text-[#0C2B3C] focus:bg-white resize-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#17904B] hover:bg-[#12783E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {language === "ar"
                ? "حفظ الملاحظة"
                : language === "fr"
                ? "Enregistrer"
                : "Save Check-In"}
            </button>
            {savedNotice && (
              <p className="text-xs font-semibold text-[#0D6241] text-center">
                {language === "ar"
                  ? "تم الحفظ في مفكرتك المحلية بنجاح"
                  : language === "fr"
                  ? "Enregistré dans votre journal local"
                  : "Saved privately to your browser"}
              </p>
            )}

            {moodEntries.length > 0 && (
              <div className="pt-3 border-t border-[#E6EFEF] space-y-2.5 max-h-[210px] overflow-y-auto">
                {moodEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-[#F4F9F9] border border-[#E0ECEB] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between text-[#0D6241] font-semibold">
                      <span>{t(moodLabels[entry.mood], language)}</span>
                      <span className="text-[#647E8B] tabular-nums">{entry.date}</span>
                    </div>
                    <p className="text-[#355260] mt-1 leading-relaxed">{entry.note}</p>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

/* ==================== CENTERS VIEW ==================== */
export function CentersView({
  language,
  initialSelectedId,
  centers = TREATMENT_CENTERS,
  accessToken,
}: {
  language: Language;
  initialSelectedId?: string | null;
  centers?: TreatmentCenter[];
  accessToken: string;
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TreatmentCenter["type"]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bookingCenter, setBookingCenter] = useState<TreatmentCenter | null>(null);
  const [bookingSent, setBookingSent] = useState(false);
  const [bookingAlias, setBookingAlias] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingConsent, setBookingConsent] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [myAppointments, setMyAppointments] = useState<AppointmentRecord[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentActionId, setAppointmentActionId] = useState<string | null>(null);
  const [appointmentMessage, setAppointmentMessage] = useState("");

  const refreshMyAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    try {
      const result = await loadMyAppointments(accessToken);
      setMyAppointments(result.appointments);
    } catch (error) {
      setAppointmentMessage(error instanceof Error ? error.message : "تعذر تحميل طلباتك.");
    } finally {
      setAppointmentsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void refreshMyAppointments();
  }, [refreshMyAppointments]);

  const handleCancelAppointment = async (appointment: AppointmentRecord) => {
    if (appointment.status !== "requested" || appointmentActionId) return;
    setAppointmentActionId(appointment.id);
    setAppointmentMessage("");
    try {
      await cancelMyAppointment(accessToken, appointment.id);
      setAppointmentMessage(language === "ar" ? "تم إلغاء الطلب." : language === "fr" ? "Demande annulée." : "Request cancelled.");
      await refreshMyAppointments();
    } catch (error) {
      setAppointmentMessage(error instanceof Error ? error.message : "تعذر إلغاء الطلب.");
    } finally {
      setAppointmentActionId(null);
    }
  };

  const appointmentStatusLabel = (status: AppointmentRecord["status"]) => {
    const labels: Record<AppointmentRecord["status"], { ar: string; fr: string; en: string }> = {
      requested: { ar: "قيد المراجعة", fr: "En attente", en: "Requested" },
      accepted: { ar: "مقبول", fr: "Accepté", en: "Accepted" },
      declined: { ar: "تعذر القبول", fr: "Refusé", en: "Declined" },
      completed: { ar: "مكتمل", fr: "Terminé", en: "Completed" },
      cancelled: { ar: "ملغى", fr: "Annulé", en: "Cancelled" },
    };
    return t(labels[status], language);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return centers.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.ar.toLowerCase().includes(q) ||
        c.name.fr.toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q) ||
        c.wilaya.ar.toLowerCase().includes(q) ||
        c.wilaya.fr.toLowerCase().includes(q) ||
        c.wilaya.en.toLowerCase().includes(q) ||
        c.wilayaCode.includes(q)
      );
    });
  }, [query, typeFilter, centers]);

  const handleCopyPhone = (center: TreatmentCenter) => {
    navigator.clipboard?.writeText(center.phone).catch(() => {});
    setCopiedId(center.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const typeLabel: Record<TreatmentCenter["type"], { ar: string; fr: string; en: string }> = {
    public: { ar: "مركز عمومي", fr: "Public", en: "Public Center" },
    hospital: { ar: "هيكل استشفائي", fr: "Hospitalier", en: "Hospital Unit" },
    association: { ar: "جمعية معتمدة", fr: "Association", en: "Certified Association" },
  };

  return (
    <div className="space-y-5 animate-gentle-in">
      <div className="surface-card rounded-[20px] p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#0C2B3C] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#0D6241]" />
              <span>
                {language === "ar"
                  ? "دليل مراكز العلاج والمرافقة في الجزائر"
                  : language === "fr"
                  ? "Annuaire des centres de soins en Algérie"
                  : "Treatment & Support Centers in Algeria"}
              </span>
            </h1>
            <p className="text-sm text-[#4B6472] mt-1">
              {language === "ar"
                ? "اضغط على الخريطة أو ابحث باسم الولاية للعثور على أقرب مركز استقبال سري."
                : language === "fr"
                ? "Cliquez sur la carte ou recherchez votre wilaya pour trouver un centre."
                : "Click a pin on the map or search by wilaya to locate confidential care near you."}
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#647E8B] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === "ar"
                  ? "ابحث بالولاية أو اسم المركز..."
                  : language === "fr"
                  ? "Wilaya ou nom du centre..."
                  : "Search wilaya or center..."
              }
              className="w-full rounded-full bg-[#EFF5F7] border border-[#D4E2E4] py-2 ps-10 pe-4 text-sm text-[#0C2B3C] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 flex-wrap">
          {(["all", "public", "hospital", "association"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTypeFilter(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === key
                  ? "bg-[#0D6241] text-white"
                  : "bg-[#EEF5F5] text-[#4B6472] hover:bg-[#DFEBE9]"
              }`}
            >
              {key === "all"
                ? language === "ar"
                  ? "الكل"
                  : language === "fr"
                  ? "Tous"
                  : "All"
                : t(typeLabel[key], language)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Panel */}
        <div className="lg:col-span-5 surface-card rounded-[20px] p-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="font-bold text-sm text-[#0C2B3C]">
              {language === "ar" ? "خريطة التغطية" : language === "fr" ? "Carte nationale" : "National Map"}
            </span>
            {selectedId && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-xs font-semibold text-[#17904B] hover:underline cursor-pointer"
              >
                {language === "ar" ? "عرض الكل" : "Show all"}
              </button>
            )}
          </div>
          <AlgeriaMapSvg
            centers={centers}
            selectedId={selectedId}
            onSelectCenter={(c) => setSelectedId(c.id)}
          />
          <p className="text-xs text-[#647E8B] mt-2 text-center">
            {language === "ar"
              ? "اضغط على أي دبوس أخضر لتمييز المركز"
              : language === "fr"
              ? "Sélectionnez un repère pour filtrer"
              : "Click any pin to highlight its details"}
          </p>
        </div>

        {/* Center Cards List */}
        <div className="lg:col-span-7 space-y-3.5">
          {filtered.length === 0 ? (
            <div className="surface-card rounded-[20px] p-8 text-center text-sm text-[#4B6472]">
              {language === "ar"
                ? "لا توجد مراكز مطابقة لبحثك حالياً."
                : language === "fr"
                ? "Aucun centre trouvé pour cette recherche."
                : "No centers match your current filter."}
            </div>
          ) : (
            filtered.map((center) => {
              const isSelected = selectedId === center.id;
              return (
                <div
                  key={center.id}
                  onClick={() => setSelectedId(center.id)}
                  className={`surface-card rounded-[18px] p-5 transition-all cursor-pointer ${
                    isSelected ? "ring-2 ring-[#17904B] bg-[#F4FBF7]" : "hover:border-[#A8CFC0]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#4B6472] mb-1">
                        <span className="font-semibold text-[#0D6241]">
                          {center.wilayaCode} · {t(center.wilaya, language)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t(typeLabel[center.type], language)}</span>
                      </div>
                      <h3 className="font-bold text-[16px] text-[#0C2B3C]">
                        {t(center.name, language)}
                      </h3>
                      <p className="text-sm text-[#4B6472] mt-1">{t(center.address, language)}</p>
                      <div className="flex items-center gap-2 flex-wrap text-xs text-[#54717F] mt-2">
                        <span>{t(center.hours, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {center.specialties.map((s) => t(s, language)).join(" · ")}
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex sm:flex-col gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(center)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#EEF5F5] text-[#0C2B3C] hover:bg-[#DFECEB] cursor-pointer whitespace-nowrap tabular-nums"
                      >
                        {copiedId === center.id ? (
                          <Check className="w-3.5 h-3.5 text-[#17904B]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span dir="ltr">{center.phone}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingCenter(center);
                          setBookingSent(false);
                          setBookingAlias("");
                          setBookingPhone("");
                          setBookingConsent(false);
                          setBookingError("");
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#17904B] hover:bg-[#12783E] text-white cursor-pointer whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        {language === "ar"
                          ? "طلب موعد"
                          : language === "fr"
                          ? "Prendre RDV"
                          : "Request Visit"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <section className="surface-card rounded-[20px] p-5 md:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-extrabold text-[#0C2B3C]">
            {language === "ar" ? "طلباتي السابقة" : language === "fr" ? "Mes demandes" : "My visit requests"}
          </h2>
          <button
            type="button"
            onClick={() => void refreshMyAppointments()}
            disabled={appointmentsLoading}
            className="rounded-lg bg-[#EEF5F5] px-3 py-2 text-xs font-bold text-[#31515d] disabled:opacity-50"
          >
            {language === "ar" ? "تحديث" : language === "fr" ? "Actualiser" : "Refresh"}
          </button>
        </div>
        {appointmentMessage && (
          <p role="status" className="text-xs text-[#4B6472]">{appointmentMessage}</p>
        )}
        {appointmentsLoading ? (
          <p className="text-xs text-[#647E8B] py-3">{language === "ar" ? "جارٍ تحميل الطلبات..." : "Loading requests..."}</p>
        ) : myAppointments.length === 0 ? (
          <p className="text-xs text-[#647E8B] py-3">{language === "ar" ? "لا توجد طلبات مسجلة على حسابك." : language === "fr" ? "Aucune demande enregistrée." : "No requests have been recorded for your account."}</p>
        ) : (
          <div className="space-y-2.5">
            {myAppointments.map((appointment) => (
              <article key={appointment.id} className="rounded-xl border border-[#E0ECEB] bg-[#F8FCFC] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#0C2B3C]">{appointment.centerName}</p>
                  <p className="text-xs text-[#647E8B] font-mono">{appointment.id}</p>
                  <span className="inline-flex rounded-full bg-[#E6F4EC] px-2.5 py-1 text-[10px] font-bold text-[#0D6241]">
                    {appointmentStatusLabel(appointment.status)}
                  </span>
                </div>
                {appointment.status === "requested" && (
                  <button
                    type="button"
                    onClick={() => void handleCancelAppointment(appointment)}
                    disabled={appointmentActionId !== null}
                    className="rounded-lg bg-[#F9ECEB] px-3 py-2 text-xs font-bold text-[#9C3434] disabled:opacity-50"
                  >
                    {language === "ar" ? "إلغاء الطلب" : language === "fr" ? "Annuler" : "Cancel request"}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Appointment Request Modal */}
      {bookingCenter && (
        <div
          className="fixed inset-0 z-50 bg-[#092230]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setBookingCenter(null)}
        >
          <div
            className="bg-white rounded-[22px] max-w-md w-full p-6 border border-[#DCE8E7] shadow-xl animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-extrabold text-lg text-[#0C2B3C]">
              {language === "ar"
                ? "طلب موعد سري"
                : language === "fr"
                ? "Demande de rendez-vous"
                : "Confidential Visit Request"}
            </h3>
            <p className="text-sm text-[#4B6472] mt-1">{t(bookingCenter.name, language)}</p>

            {bookingSent ? (
              <div className="mt-5 rounded-xl bg-[#E6F4EC] border border-[#C3E5D0] p-4 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#17904B] mx-auto" />
                <p className="text-sm font-bold text-[#0D6241]">
                  {language === "ar"
                    ? "تم تسجيل طلبك المبدئي بنجاح"
                    : language === "fr"
                    ? "Votre demande a été enregistrée"
                    : "Your preliminary request has been saved"}
                </p>
                <p className="text-xs text-[#355260]">
                  {language === "ar"
                    ? `يمكنك أيضاً الاتصال مباشرة على ${bookingCenter.phone}`
                    : `Direct line: ${bookingCenter.phone}`}
                </p>
                <button
                  type="button"
                  onClick={() => setBookingCenter(null)}
                  className="mt-2 px-5 py-2 rounded-xl bg-[#17904B] text-white text-sm font-semibold cursor-pointer"
                >
                  {language === "ar" ? "إغلاق" : "Close"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!bookingCenter || bookingSubmitting) return;
                  setBookingSubmitting(true);
                  setBookingError("");
                  try {
                    await createAppointmentRequest(accessToken, {
                      centerId: bookingCenter.id,
                      centerName: t(bookingCenter.name, language),
                      contactAlias: bookingAlias,
                      contactPhone: bookingPhone,
                      consentDataProcessing: true,
                    });
                    setBookingSent(true);
                    await refreshMyAppointments();
                  } catch (error) {
                    setBookingError(error instanceof Error ? error.message : "تعذر إرسال طلب الموعد.");
                  } finally {
                    setBookingSubmitting(false);
                  }
                }}
                className="mt-4 space-y-3"
              >
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={bookingAlias}
                  onChange={(e) => setBookingAlias(e.target.value)}
                  type="text"
                  autoComplete="given-name"
                  placeholder={
                    language === "ar"
                      ? "الاسم المستعار أو الأول"
                      : language === "fr"
                      ? "Prénom ou pseudonyme"
                      : "First name or alias"
                  }
                  className="w-full rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-2.5 text-sm"
                />
                <input
                  required
                  minLength={6}
                  maxLength={30}
                  value={bookingPhone}
                  onChange={(e) => setBookingPhone(e.target.value)}
                  type="tel"
                  autoComplete="tel"
                  placeholder={
                    language === "ar"
                      ? "رقم الهاتف للتواصل السري"
                      : language === "fr"
                      ? "Numéro de téléphone"
                      : "Phone number"
                  }
                  className="w-full rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-2.5 text-sm"
                />
                <label className="flex items-start gap-2 text-xs leading-relaxed text-[#4B6472]">
                  <input
                    required
                    type="checkbox"
                    checked={bookingConsent}
                    onChange={(e) => setBookingConsent(e.target.checked)}
                    className="mt-0.5 accent-[#17904B]"
                  />
                  <span>
                    {language === "ar"
                      ? "أوافق على استخدام الاسم المستعار ورقم الهاتف لإرسال طلب الموعد والتواصل بشأنه فقط."
                      : language === "fr"
                      ? "J’accepte que mon pseudonyme et mon téléphone soient utilisés uniquement pour traiter cette demande."
                      : "I agree to use my alias and phone number only to process this visit request."}
                  </span>
                </label>
                {bookingError && (
                  <p role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                    {bookingError}
                  </p>
                )}
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingCenter(null)}
                    className="flex-1 py-2.5 rounded-xl bg-[#EEF5F5] text-[#4B6472] text-sm font-semibold cursor-pointer"
                  >
                    {language === "ar" ? "إلغاء" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={!bookingConsent || bookingSubmitting}
                    className="flex-1 py-2.5 rounded-xl bg-[#17904B] hover:bg-[#12783E] text-white text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {bookingSubmitting
                      ? (language === "ar" ? "جارٍ الإرسال..." : "Sending...")
                      : language === "ar" ? "إرسال الطلب" : "Submit"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== SUPPORT VIEW ==================== */
export function SupportView({
  language,
  accessToken,
  onBrowseCenters,
}: {
  language: Language;
  accessToken: string;
  onBrowseCenters: () => void;
}) {
  const [breathingActive, setBreathingActive] = useState(true);
  const [calmTheme, setCalmTheme] = useState<"hope" | "patience" | "new_step" | "self_care">("hope");
  const [calmCard, setCalmCard] = useState<{ headline: string; subline: string } | null>(null);
  const [calmLoading, setCalmLoading] = useState(false);
  const [calmError, setCalmError] = useState("");
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantReply, setAssistantReply] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");

  const submitAssistantQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    const question = assistantQuestion.trim();
    if (!question || assistantLoading) return;
    setAssistantLoading(true);
    setAssistantError("");
    setAssistantReply("");
    try {
      const result = await askPlatformAssistant(accessToken, question, language);
      setAssistantReply(result.reply);
      setAssistantQuestion("");
    } catch (error) {
      setAssistantError(error instanceof Error ? error.message : "تعذر الاتصال بالمساعد.");
    } finally {
      setAssistantLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-gentle-in">
      <section className="surface-card rounded-[20px] p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#0D6241]">
          <Sparkles className="w-5 h-5" />
          <h2 className="font-extrabold">{language === "ar" ? "بطاقة دعم هادئة" : language === "fr" ? "Carte d’encouragement" : "Calm support card"}</h2>
        </div>
        <p className="text-xs text-[#4B6472]">
          {language === "ar"
            ? "أنشئ رسالة تشجيع عامة دون إدخال معلومات شخصية. لا تُحفظ اختياراتك أو البطاقة في الحساب."
            : language === "fr"
            ? "Générez un message d’encouragement général sans saisir d’informations personnelles. Rien n’est enregistré."
            : "Generate a general encouragement message without entering personal information. Your choice and card are not saved."}
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={calmTheme}
            onChange={(event) => setCalmTheme(event.target.value as typeof calmTheme)}
            className="flex-1 rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-2.5 text-sm"
          >
            <option value="hope">{language === "ar" ? "الأمل" : language === "fr" ? "Espoir" : "Hope"}</option>
            <option value="patience">{language === "ar" ? "الصبر" : language === "fr" ? "Patience" : "Patience"}</option>
            <option value="new_step">{language === "ar" ? "خطوة جديدة" : language === "fr" ? "Nouveau départ" : "A new step"}</option>
            <option value="self_care">{language === "ar" ? "العناية بالنفس" : language === "fr" ? "Prendre soin de soi" : "Self-care"}</option>
          </select>
          <button
            type="button"
            disabled={calmLoading}
            onClick={async () => {
              setCalmLoading(true);
              setCalmError("");
              try {
                const result = await createCalmCard(accessToken, calmTheme, language);
                setCalmCard(result);
              } catch (error) {
                setCalmError(error instanceof Error ? error.message : "تعذر إنشاء البطاقة.");
              } finally {
                setCalmLoading(false);
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6241] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {calmLoading ? (language === "ar" ? "جارٍ الإنشاء..." : "Generating...")
              : (language === "ar" ? "إنشاء بطاقة" : language === "fr" ? "Créer la carte" : "Create card")}
          </button>
        </div>
        {calmError && <p role="alert" className="text-xs text-red-700">{calmError}</p>}
        {calmCard && (
          <div className="rounded-2xl border border-[#C6E5D2] bg-[#E6F4EC] p-5 text-center space-y-2">
            <p className="font-extrabold text-lg text-[#0D6241]">{calmCard.headline}</p>
            <p className="text-sm leading-relaxed text-[#355260]">{calmCard.subline}</p>
          </div>
        )}
      </section>

      <section className="surface-card rounded-[20px] p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#0D6241]">
          <MessageCircle className="w-5 h-5" />
          <h2 className="font-extrabold">{language === "ar" ? "مساعد معلومات المنصة" : language === "fr" ? "Assistant d’information" : "Platform information assistant"}</h2>
        </div>
        <p className="text-xs leading-relaxed text-[#4B6472]">
          {language === "ar"
            ? "اسأل عن طريقة استخدام المنصة وخدماتها فقط. لا تكتب بياناتك الشخصية أو تفاصيل صحية خاصة. المساعد للتوجيه المعلوماتي وليس للتشخيص أو العلاج."
            : language === "fr"
            ? "Posez uniquement des questions sur la plateforme et ses services. N’envoyez aucune donnée personnelle ou information médicale privée. Cet assistant informe, il ne diagnostique ni ne soigne."
            : "Ask only about using the platform and its services. Do not enter personal details or private health information. This assistant provides information, not diagnosis or treatment."}
        </p>
        <form onSubmit={(event) => void submitAssistantQuestion(event)} className="space-y-3">
          <textarea
            value={assistantQuestion}
            onChange={(event) => setAssistantQuestion(event.target.value)}
            maxLength={1200}
            rows={3}
            required
            placeholder={language === "ar" ? "كيف أجد مركزاً قريباً؟" : language === "fr" ? "Comment trouver un centre ?" : "How do I find a centre?"}
            className="w-full rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-3 text-sm resize-y"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={assistantLoading || !assistantQuestion.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D6241] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" />
              {assistantLoading
                ? (language === "ar" ? "جارٍ التحضير..." : "Preparing...")
                : (language === "ar" ? "إرسال السؤال" : language === "fr" ? "Envoyer" : "Send question")}
            </button>
          </div>
        </form>
        {assistantError && <p role="alert" className="text-xs text-red-700">{assistantError}</p>}
        {assistantReply && (
          <div role="status" className="rounded-2xl border border-[#C6E5D2] bg-[#E6F4EC] p-4 text-sm leading-relaxed text-[#244A3B] whitespace-pre-wrap">
            {assistantReply}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Guided Breathing Exercise */}
        <div className="lg:col-span-5 surface-card rounded-[20px] p-6 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 text-[#0D6241] font-bold text-base mb-1">
            <Wind className="w-5 h-5" />
            <h2>
              {language === "ar"
                ? "تمرين التنفس الهادئ"
                : language === "fr"
                ? "Exercice de respiration"
                : "Calm Breathing Exercise"}
            </h2>
          </div>
          <p className="text-xs text-[#4B6472] mb-6">
            {language === "ar"
              ? "شهيق 4 ثوانٍ · ثبات 4 ثوانٍ · زفير 4 ثوانٍ"
              : language === "fr"
              ? "Inspirez 4s · Maintenez 4s · Expirez 4s"
              : "Inhale 4s · Hold 4s · Exhale 4s"}
          </p>

          <div className="relative w-44 h-44 flex items-center justify-center my-2">
            <div
              className={`absolute inset-0 rounded-full bg-[#DCEFE4] ${
                breathingActive ? "animate-breath" : ""
              }`}
            />
            <div
              className={`absolute inset-5 rounded-full bg-[#BEE4CF] ${
                breathingActive ? "animate-breath" : ""
              }`}
            />
            <div className="relative w-24 h-24 rounded-full bg-[#0D6241] text-white flex items-center justify-center font-bold text-sm shadow-sm">
              {breathingActive
                ? language === "ar"
                  ? "تنفس بهدوء"
                  : language === "fr"
                  ? "Respirez"
                  : "Breathe"
                : language === "ar"
                ? "متوقف"
                : "Paused"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBreathingActive((v) => !v)}
            className="mt-6 px-6 py-2.5 rounded-xl bg-[#17904B] hover:bg-[#12783E] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {breathingActive
              ? language === "ar"
                ? "إيقاف مؤقت"
                : language === "fr"
                ? "Pause"
                : "Pause"
              : language === "ar"
              ? "متابعة التمرين"
              : language === "fr"
              ? "Reprendre"
              : "Resume"}
          </button>
        </div>

        {/* Consent-based appointment path */}
        <div className="lg:col-span-7 surface-card rounded-[20px] overflow-hidden">
          <div className="bg-[#0D6241] text-white px-6 py-3.5 flex items-center gap-2 font-bold text-sm">
            <Heart className="w-4 h-4" />
            <span>
              {language === "ar"
                ? "التواصل مع فريق المرافقة"
                : language === "fr"
                ? "Contacter l’équipe d’accompagnement"
                : "Contact the care team"}
            </span>
          </div>
          <div className="p-6 space-y-4">
            <p className="text-sm leading-relaxed text-[#355260]">
              {language === "ar"
                ? "لإرسال طلب تواصل حقيقي، اختر مركزاً من الدليل واملأ نموذج الموعد بموافقتك. لا نرسل مذكراتك أو نصوصك الشخصية عبر هذا القسم."
                : language === "fr"
                ? "Pour envoyer une vraie demande, choisissez un centre et utilisez le formulaire de rendez-vous avec votre consentement. Vos notes privées ne sont pas transmises."
                : "To send a real request, choose a centre and use the appointment form with your consent. Private journal entries are not sent from this section."}
            </p>
            <div className="rounded-xl bg-[#F2F8F6] border border-[#DCE8E7] p-4 flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#0D6241] shrink-0" />
              <p className="text-xs leading-relaxed text-[#4B6472]">
                {language === "ar"
                  ? "يُطلب الاسم المستعار ورقم التواصل فقط، ولا يُرسل الطلب إلا بعد موافقتك الصريحة."
                  : language === "fr"
                  ? "Seuls un pseudonyme et un numéro de contact sont demandés, après votre accord explicite."
                  : "Only an alias and contact number are requested, and the request is sent only after your explicit consent."}
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseCenters}
              className="w-full px-6 py-3 rounded-xl bg-[#17904B] hover:bg-[#12783E] text-white text-sm font-semibold cursor-pointer"
            >
              {language === "ar" ? "استعراض المراكز وطلب موعد" : language === "fr" ? "Voir les centres et demander un rendez-vous" : "Browse centres and request a visit"}
            </button>
          </div>
        </div>
      </div>

      {/* Emergency Helpline Strip */}
      <div className="rounded-[20px] bg-[#E6F4EC] border border-[#C6E5D2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0D6241] text-white flex items-center justify-center shrink-0">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-[#095234]">
              {language === "ar"
                ? "خط الاستماع والمساعدة الفورية — متاح 24/7"
                : language === "fr"
                ? "Ligne d'écoute immédiate — Disponible 24/7"
                : "Immediate Listening Line — Available 24/7"}
            </h3>
            <p className="text-xs text-[#355260] mt-0.5">
              {language === "ar"
                ? "فريق متخصص للاستماع السري والمرافقة في أي وقت تحتاج فيه للدعم."
                : "Dedicated confidential listening team ready whenever you need to talk."}
            </p>
          </div>
        </div>
        <a
          href="tel:3033"
          dir="ltr"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D6241] hover:bg-[#094D33] text-white font-bold text-sm whitespace-nowrap tabular-nums"
        >
          <Phone className="w-4 h-4" />
          3033
        </a>
      </div>
    </div>
  );
}

/* ==================== SERVICES VIEW ==================== */
export function ServicesView({ language, services = SERVICES_LIST }: { language: Language; services?: ServiceItem[] }) {
  const [filter, setFilter] = useState<"all" | ServiceItem["category"]>("all");
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  const catLabels: Record<ServiceItem["category"], { ar: string; fr: string; en: string }> = {
    psychological: { ar: "دعم نفسي", fr: "Psychologique", en: "Psychological" },
    family: { ar: "دعم أسري", fr: "Familial", en: "Family" },
    social: { ar: "إدماج اجتماعي", fr: "Social", en: "Social" },
    legal: { ar: "إرشاد قانوني", fr: "Juridique", en: "Legal" },
  };

  const visible = services.filter((s) => filter === "all" || s.category === filter);

  return (
    <div className="space-y-5 animate-gentle-in">
      <div className="surface-card rounded-[20px] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0C2B3C]">
            {language === "ar"
              ? "دليل الخدمات والمرافقة"
              : language === "fr"
              ? "Guide des services d'accompagnement"
              : "Services & Guidance Directory"}
          </h1>
          <p className="text-sm text-[#4B6472] mt-1">
            {language === "ar"
              ? "استعرض كافة خدمات الدعم النفسي والأسري والاجتماعي المتاحة."
              : "Browse available psychological, family, social, and legal support services."}
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["all", "psychological", "family", "social", "legal"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                filter === k
                  ? "bg-[#0D6241] text-white"
                  : "bg-[#EEF5F5] text-[#4B6472] hover:bg-[#DFEBE9]"
              }`}
            >
              {k === "all"
                ? language === "ar"
                  ? "الكل"
                  : "All"
                : t(catLabels[k], language)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((srv) => (
          <div
            key={srv.id}
            className="surface-card rounded-[20px] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="text-xs font-semibold text-[#0D6241] mb-1.5">
                {t(catLabels[srv.category], language)} ·{" "}
                <span className="text-[#647E8B] tabular-nums" dir="ltr">
                  {srv.contactLine}
                </span>
              </div>
              <h3 className="font-bold text-lg text-[#0C2B3C]">{t(srv.title, language)}</h3>
              <p className="text-sm text-[#4B6472] mt-1.5 leading-relaxed">
                {t(srv.summary, language)}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E6EFEF]">
              <span className="text-xs text-[#647E8B]">{t(srv.eligibility, language)}</span>
              <button
                type="button"
                onClick={() => setSelectedService(srv)}
                className="inline-flex items-center gap-1 text-sm font-bold text-[#17904B] hover:text-[#0D6241] cursor-pointer whitespace-nowrap"
              >
                <span>{language === "ar" ? "التفاصيل" : "Details"}</span>
                {language === "ar" ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedService && (
        <div
          className="fixed inset-0 z-50 bg-[#092230]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="bg-white rounded-[22px] max-w-lg w-full p-6 border border-[#DCE8E7] shadow-xl animate-gentle-in space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-semibold text-[#0D6241]">
              {t(catLabels[selectedService.category], language)}
            </div>
            <h3 className="text-xl font-extrabold text-[#0C2B3C]">
              {t(selectedService.title, language)}
            </h3>
            <p className="text-sm text-[#355260] leading-relaxed">
              {t(selectedService.details, language)}
            </p>
            <div className="rounded-xl bg-[#F2F8F6] p-3.5 text-xs text-[#355260] space-y-1">
              <div>
                <strong>{language === "ar" ? "الفئة المعنية:" : "Eligibility:"}</strong>{" "}
                {t(selectedService.eligibility, language)}
              </div>
              <div className="tabular-nums">
                <strong>{language === "ar" ? "التواصل:" : "Contact:"}</strong>{" "}
                <span dir="ltr">{selectedService.contactLine}</span>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="px-5 py-2 rounded-xl bg-[#17904B] text-white text-sm font-semibold cursor-pointer"
              >
                {language === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== SETTINGS VIEW ==================== */
export function SettingsView({
  prefs,
  onUpdatePrefs,
  onResetProgress,
}: {
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onResetProgress: () => void;
}) {
  const [savedToast, setSavedToast] = useState(false);
  const language = prefs.language;

  const notifySaved = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="max-w-3xl space-y-5 animate-gentle-in">
      <div className="surface-card rounded-[20px] overflow-hidden">
        <div className="bg-[#0D6241] text-white px-6 py-3.5 font-bold text-sm">
          {language === "ar" ? "إعدادات الحساب والخصوصية" : "Account & Privacy Settings"}
        </div>
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4B6472] mb-1.5">
                {language === "ar" ? "الاسم المعروض" : "Display Name"}
              </label>
              <input
                type="text"
                value={prefs.displayName}
                onChange={(e) => {
                  onUpdatePrefs({ displayName: e.target.value });
                  notifySaved();
                }}
                className="w-full rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4B6472] mb-1.5">
                {language === "ar" ? "اللغة المفضلة" : "Language"}
              </label>
              <select
                value={prefs.language}
                onChange={(e) => {
                  onUpdatePrefs({ language: e.target.value as Language });
                  notifySaved();
                }}
                className="w-full rounded-xl border border-[#D4E2E4] bg-[#F8FCFD] px-3.5 py-2.5 text-sm"
              >
                <option value="ar">العربية (RTL)</option>
                <option value="fr">Français (LTR)</option>
                <option value="en">English (LTR)</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E6EFEF]">
            {[
              {
                key: "notifyReminders" as const,
                label: {
                  ar: "تذكيرات التقدم والجلسات",
                  fr: "Rappels de séances",
                  en: "Session & progress reminders",
                },
              },
              {
                key: "notifyUpdates" as const,
                label: {
                  ar: "تنبيهات المقالات والمستجدات الصحية",
                  fr: "Actualités et sensibilisation",
                  en: "Wellness news & updates",
                },
              },
              {
                key: "anonymousMode" as const,
                label: {
                  ar: "إخفاء الاسم الحقيقي في الواجهة الرئيسية",
                  fr: "Mode discret sur l'accueil",
                  en: "Discreet display mode on dashboard",
                },
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 py-2 cursor-pointer"
              >
                <span className="text-sm font-medium text-[#0C2B3C]">
                  {t(item.label, language)}
                </span>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => {
                    onUpdatePrefs({ [item.key]: e.target.checked });
                    notifySaved();
                  }}
                  className="w-4 h-4 accent-[#17904B] cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E6EFEF] flex items-center justify-between flex-wrap gap-3">
            <button
              type="button"
              onClick={onResetProgress}
              className="px-4 py-2 rounded-xl border border-[#E5C9C9] text-[#9B2C2C] text-xs font-semibold hover:bg-[#FDF2F2] cursor-pointer"
            >
              {language === "ar"
                ? "إعادة ضبط التقدم إلى 70%"
                : "Reset Progress to Default (70%)"}
            </button>
            {savedToast && (
              <span className="text-xs font-semibold text-[#17904B]">
                {language === "ar" ? "تم حفظ التغييرات" : "Changes saved"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== HELP VIEW ==================== */
export function HelpView({ language, faqs = FAQ_ITEMS }: { language: Language; faqs?: FAQItem[] }) {
  const [openFaq, setOpenFaq] = useState<string>(faqs[0]?.id || "");

  return (
    <div className="max-w-3xl space-y-5 animate-gentle-in">
      <div className="rounded-[20px] bg-[#E6F4EC] border border-[#C6E5D2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0D6241] text-white flex items-center justify-center shrink-0">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-[#095234]">
              {language === "ar" ? "مركز المساعدة 24/7" : "24/7 Help Center"}
            </h1>
            <p className="text-sm text-[#355260]">
              {language === "ar"
                ? "نحن هنا دائماً للاستماع إليك وتوجيهك بسرية تامة."
                : "Always available for confidential support and direction."}
            </p>
          </div>
        </div>
        <a
          href="tel:3033"
          dir="ltr"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#17904B] text-white font-bold text-sm tabular-nums whitespace-nowrap"
        >
          <Phone className="w-4 h-4" />
          3033
        </a>
      </div>

      <div className="surface-card rounded-[20px] overflow-hidden">
        <div className="bg-[#0D6241] text-white px-6 py-3.5 font-bold text-sm">
          {language === "ar" ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
        </div>
        <div className="divide-y divide-[#E7F0EF]">
          {faqs.map((item) => {
            const isOpen = openFaq === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? "" : item.id)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-start hover:bg-[#F7FBFA] cursor-pointer"
                >
                  <span className="font-bold text-sm text-[#0C2B3C]">{t(item.q, language)}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#0D6241] shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-4 text-sm text-[#4B6472] leading-relaxed">
                    {t(item.a, language)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
