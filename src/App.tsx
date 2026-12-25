import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Heart,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Users,
  X,
  CalendarDays,
  Images,
  Info,
} from "lucide-react";
import {
  FAQ_ITEMS,
  HERO_BANNER_IMAGE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROGRAMS,
  NEWS_ARTICLES,
  SERVICES_LIST,
  TREATMENT_CENTERS,
  UI_COPY,
  t,
} from "./data/platformData";
import {
  Language,
  MoodEntry,
  NavRoute,
  NewsArticle,
  NotificationItem,
  RecoveryProgram,
  UserPreferences,
  ManagedPage,
  PlatformEvent,
  GalleryItem,
  PlatformSurvey,
} from "./types";
import {
  AlgeriaFlagIcon,
  AlgeriaMapSvg,
  AlgiersSkylineSilhouette,
  FooterAlgerianWave,
  HeartLineMark,
  HeroBotanicalOverlay,
  ProgressRing,
  RecoveryLogoMark,
} from "./components/BrandAssets";
import {
  CentersView,
  HelpView,
  ProgramsView,
  ServicesView,
  SettingsView,
  SupportView,
} from "./components/SecondaryViews";
import { EditableSvgStudio } from "./components/EditableSvgStudio";
import { ManagedAboutView, ManagedEventsView, ManagedGalleryView, ManagedSurveysView } from "./components/ManagedContentViews";
import { INITIAL_GALLERY_ITEMS, INITIAL_MANAGED_PAGES, INITIAL_PLATFORM_EVENTS, INITIAL_PLATFORM_SURVEYS } from "./data/managedContent";
import { AdminDashboard, isValidAdminContent, isValidVisualPatchMap } from "./components/AdminDashboard";
import type { PatchMap } from "./components/AdminDashboard";
import { DEFAULT_ADMIN_SITE_CONFIG, isValidAdminInterfaceCopy, isValidAdminMediaAssets, isValidAdminSiteConfig } from "./components/AdminControlStudio";
import type { AdminInterfaceCopy, AdminMediaAsset, AdminSiteConfig } from "./components/AdminControlStudio";
import { AdminAppointmentsPanel } from "./components/AdminAppointmentsPanel";
import { SpecialistInbox } from "./components/SpecialistInbox";
import type { AdminContent } from "./components/AdminDashboard";
import { AuthGate } from "./components/AuthGate";
import {
  clearAuthSession,
  getAdminAccess,
  loadModuleProgress,
  restoreAuthSession,
  syncModuleProgress,
  loadRecoveryCmsState,
  saveRecoveryCmsDraft,
  publishRecoveryCmsDraft,
  loadRecoveryCmsVersions,
  restoreRecoveryCmsVersion,
} from "./lib/firebaseRest";
import type { AuthSession } from "./lib/firebaseRest";
import {
  loadCurrentRole,
} from "./lib/apiClient";

const STORAGE_KEY_MODULES = "recovery_dz_completed_modules_v1";
const STORAGE_KEY_PREFS = "recovery_dz_prefs_v1";
const STORAGE_KEY_MOODS = "recovery_dz_moods_v1";

function loadAdminContent(): AdminContent {
  return {
    programs: structuredClone(INITIAL_PROGRAMS),
    centers: structuredClone(TREATMENT_CENTERS),
    services: structuredClone(SERVICES_LIST),
    news: structuredClone(NEWS_ARTICLES),
    faqs: structuredClone(FAQ_ITEMS),
    pages: structuredClone(INITIAL_MANAGED_PAGES),
    events: structuredClone(INITIAL_PLATFORM_EVENTS),
    gallery: structuredClone(INITIAL_GALLERY_ITEMS),
    surveys: structuredClone(INITIAL_PLATFORM_SURVEYS),
  };
}

function normalizeAdminContent(value: unknown): AdminContent | null {
  if (!isValidAdminContent(value) || !value || typeof value !== "object") return null;
  const defaults = loadAdminContent();
  const stored = value as Partial<AdminContent>;
  return {
    ...defaults,
    ...stored,
    pages: Array.isArray(stored.pages) ? stored.pages : defaults.pages,
    events: Array.isArray(stored.events) ? stored.events : defaults.events,
    gallery: Array.isArray(stored.gallery) ? stored.gallery : defaults.gallery,
    surveys: Array.isArray(stored.surveys) ? stored.surveys : defaults.surveys,
  };
}

const LEGACY_VISUAL_PATCH_KEY = "recovery_dz_admin_visual_patches_v1";

function unpackRecoveryCmsPayload(value: unknown): { content: unknown; visualPatches: PatchMap; siteConfig: AdminSiteConfig; interfaceCopy: AdminInterfaceCopy; mediaAssets: AdminMediaAsset[] } {
  if (value && typeof value === "object" && !Array.isArray(value) && "content" in value) {
    const envelope = value as { content?: unknown; visualPatches?: unknown; siteConfig?: unknown; interfaceCopy?: unknown; mediaAssets?: unknown };
    return {
      content: envelope.content,
      visualPatches: isValidVisualPatchMap(envelope.visualPatches) ? envelope.visualPatches : {},
      siteConfig: isValidAdminSiteConfig(envelope.siteConfig) ? envelope.siteConfig : structuredClone(DEFAULT_ADMIN_SITE_CONFIG),
      interfaceCopy: isValidAdminInterfaceCopy(envelope.interfaceCopy) ? envelope.interfaceCopy : structuredClone(UI_COPY),
      mediaAssets: isValidAdminMediaAssets(envelope.mediaAssets) ? envelope.mediaAssets : [],
    };
  }
  return { content: value, visualPatches: {}, siteConfig: structuredClone(DEFAULT_ADMIN_SITE_CONFIG), interfaceCopy: structuredClone(UI_COPY), mediaAssets: [] };
}
const DEFAULT_PREFS: UserPreferences = {
  displayName: "",
  email: "",
  language: "ar",
  textSize: "normal",
  notifyReminders: true,
  notifyUpdates: true,
  anonymousMode: false,
};

function ProgramCardIcon({
  id,
  color,
}: {
  id: RecoveryProgram["id"];
  color: string;
}) {
  const style = { color };
  if (id === "life") return <Sprout className="w-12 h-12" style={style} strokeWidth={1.85} />;
  if (id === "mental") return <Heart className="w-12 h-12" style={style} strokeWidth={1.85} />;
  if (id === "relapse") return <ShieldCheck className="w-12 h-12" style={style} strokeWidth={1.85} />;
  return <Users className="w-12 h-12" style={style} strokeWidth={1.85} />;
}

interface RecoveryDashboardProps {
  session: AuthSession;
  isAdmin: boolean;
  onSignOut: () => void;
}

function RecoveryDashboard({ session, isAdmin, onSignOut }: RecoveryDashboardProps) {
  const userModulesStorageKey = `${STORAGE_KEY_MODULES}:${session.uid}`;
  const userPrefsStorageKey = `${STORAGE_KEY_PREFS}:${session.uid}`;
  const userMoodsStorageKey = `${STORAGE_KEY_MOODS}:${session.uid}`;
  const [progressCloudReady, setProgressCloudReady] = useState(false);
  const [progressCloudStatus, setProgressCloudStatus] = useState<
    "loading" | "saved" | "saving" | "error"
  >("loading");
  const [progressCloudError, setProgressCloudError] = useState("");
  const [progressReloadKey, setProgressReloadKey] = useState(0);
  const [route, setRoute] = useState<NavRoute>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [newsIndex, setNewsIndex] = useState(0);
  const [activeProgramId, setActiveProgramId] = useState<RecoveryProgram["id"]>("family");
  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [activeNewsModal, setActiveNewsModal] = useState<NewsArticle | null>(null);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminContent, setAdminContent] = useState<AdminContent>(loadAdminContent);
  const [visualPatches, setVisualPatches] = useState<PatchMap>({});
  const [siteConfig, setSiteConfig] = useState<AdminSiteConfig>(() => structuredClone(DEFAULT_ADMIN_SITE_CONFIG));
  const [interfaceCopy, setInterfaceCopy] = useState<AdminInterfaceCopy>(() => structuredClone(UI_COPY));
  const [mediaAssets, setMediaAssets] = useState<AdminMediaAsset[]>([]);
  const [adminWorkflowOpen, setAdminWorkflowOpen] = useState(false);
  const [accountRole, setAccountRole] = useState<"recovering" | "family" | "specialist" | "admin">(isAdmin ? "admin" : "recovering");
  const [cmsLoadReady, setCmsLoadReady] = useState(false);
  const [cmsDirty, setCmsDirty] = useState(false);
  const [cmsStatus, setCmsStatus] = useState<"loading" | "saving" | "saved" | "published" | "error">("loading");
  const [cmsStatusMessage, setCmsStatusMessage] = useState("");
  const [cmsRevision, setCmsRevision] = useState(0);
  const cmsRevisionRef = useRef(0);
  const cmsEditVersionRef = useRef(0);
  const adminLogoTap = useRef({ count: 0, lastAt: 0 });
  const programs = adminContent.programs;
  const centers = adminContent.centers;
  const services = adminContent.services;
  const newsArticles = adminContent.news;
  const faqs = adminContent.faqs;

  const [completedModules, setCompletedModules] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(userModulesStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
          return parsed;
        }
      }
    } catch {
      // Cloud data will replace any missing or invalid local cache.
    }
    return [];
  });
  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    try {
      const saved = localStorage.getItem(userPrefsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<UserPreferences>;
        return {
          ...DEFAULT_PREFS,
          ...parsed,
          displayName: parsed.displayName || session.displayName,
          email: session.email,
        };
      }
    } catch {
      // ignore invalid local preference cache
    }
    return {
      ...DEFAULT_PREFS,
      displayName: session.displayName,
      email: session.email,
    };
  });

  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>(() => {
    try {
      const saved = localStorage.getItem(userMoodsStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed as MoodEntry[];
      }
    } catch {
      // ignore invalid local mood cache
    }
    return [];
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const langRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const lang = prefs.language;
  const isRtl = lang === "ar";

  useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang, isRtl]);

  useEffect(() => {
    document.title = siteConfig.shortCode ? siteConfig.brandName + " · " + siteConfig.shortCode : siteConfig.brandName;
  }, [siteConfig.brandName, siteConfig.shortCode]);

  useEffect(() => {
    const safeColor = (value: string, fallback: string) => /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
    const theme = siteConfig.theme;
    const ink = safeColor(theme.ink, "#0C2B3C");
    const muted = safeColor(theme.muted, "#4B6472");
    const subtle = safeColor(theme.subtle, "#78909A");
    const gold = safeColor(theme.gold, "#C89B3C");
    const primary = safeColor(theme.primary, "#0D6241");
    const styleId = "recovery-dz-admin-theme";
    let style = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }
    style.textContent = `
      #root [class*="text-[#0C2B3C]"], #root [class*="text-[#0c2b3c]"] { color: ${ink} !important; }
      #root [class*="text-[#4B6472]"], #root [class*="text-[#355260]"] { color: ${muted} !important; }
      #root [class*="text-[#78909A]"], #root [class*="text-[#78909a]"] { color: ${subtle} !important; }
      #root [class*="text-[#C89B3C]"] { color: ${gold} !important; }
      #root [class*="text-[#0D6241]"], #root [class*="text-[#0d6241]"] { color: ${primary} !important; }
      #root [class*="bg-[#0D6241]"], #root [class*="bg-[#0d6241]"] { background-color: ${primary} !important; }
    `;
    return () => { style?.remove(); };
  }, [siteConfig.theme]);

  const isHomeSectionEnabled = (id: string) =>
    siteConfig.homeSections.find((section) => section.id === id)?.enabled ?? true;
  const homeSectionOrder = (id: string) => {
    const index = siteConfig.homeSections.findIndex((section) => section.id === id);
    return index < 0 ? 99 : index;
  };

  useEffect(() => {
    let active = true;
    setProgressCloudReady(false);
    setProgressCloudStatus("loading");
    setProgressCloudError("");

    loadModuleProgress(session)
      .then((cloudModules) => {
        if (!active) return;
        setCompletedModules(cloudModules);
        setProgressCloudReady(true);
        setProgressCloudStatus("saved");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setProgressCloudReady(false);
        setProgressCloudStatus("error");
        setProgressCloudError(
          error instanceof Error ? error.message : "تعذر قراءة تقدم الحساب من قاعدة البيانات."
        );
      });

    return () => {
      active = false;
    };
  }, [session.uid, session.idToken, progressReloadKey]);

  useEffect(() => {
    if (!progressCloudReady) return;
    try {
      localStorage.setItem(userModulesStorageKey, JSON.stringify(completedModules));
    } catch {
      // The cloud record remains authoritative if local cache storage is unavailable.
    }
  }, [completedModules, progressCloudReady, userModulesStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(userPrefsStorageKey, JSON.stringify(prefs));
    } catch {
      // Preferences remain available in memory for this session.
    }
  }, [prefs, userPrefsStorageKey]);

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      setAccountRole("admin");
      return () => { active = false; };
    }
    loadCurrentRole(session.idToken)
      .then((result) => {
        if (active) setAccountRole(result.role);
      })
      .catch(() => {
        if (active) setAccountRole("recovering");
      });
    return () => { active = false; };
  }, [session.idToken, isAdmin]);

  useEffect(() => {
    let active = true;
    setCmsLoadReady(false);
    setCmsDirty(false);
    setCmsStatus("loading");
    setCmsStatusMessage("");

    const loadContent = async () => {
      try {
        const storedState = await loadRecoveryCmsState(session, isAdmin ? "draft" : "published");
        const storedPayload = unpackRecoveryCmsPayload(storedState.payload);
        const storedContent = storedPayload.content as Partial<AdminContent> | null;
        const hasValidDraft = isAdmin && isValidAdminContent(storedPayload.content)
          && Array.isArray(storedContent?.pages) && Array.isArray(storedContent?.events) && Array.isArray(storedContent?.gallery) && Array.isArray(storedContent?.surveys);
        let resolvedPayload = storedPayload;
        const draftRevision = isAdmin ? storedState.revision : 0;

        if (!isValidAdminContent(resolvedPayload.content)) {
          const published = await loadRecoveryCmsState(session, "published");
          const publishedPayload = unpackRecoveryCmsPayload(published.payload);
          if (isValidAdminContent(publishedPayload.content)) resolvedPayload = publishedPayload;
        }

        if (!active) return;
        const normalizedContent = normalizeAdminContent(resolvedPayload.content);
        if (normalizedContent) setAdminContent(normalizedContent);
        let visualPatchesToLoad = resolvedPayload.visualPatches;
        let migratedLegacyPatches = false;
        if (isAdmin && Object.keys(visualPatchesToLoad).length === 0) {
          try {
            const legacyRaw = localStorage.getItem(LEGACY_VISUAL_PATCH_KEY);
            if (legacyRaw) {
              const legacyPatches: unknown = JSON.parse(legacyRaw);
              if (isValidVisualPatchMap(legacyPatches) && Object.keys(legacyPatches).length > 0) {
                visualPatchesToLoad = legacyPatches;
                migratedLegacyPatches = true;
              }
            }
          } catch {
            // Ignore malformed legacy data; cloud state remains authoritative.
          }
        }
        setVisualPatches(visualPatchesToLoad);
        setSiteConfig(resolvedPayload.siteConfig);
        setInterfaceCopy(resolvedPayload.interfaceCopy);
        setMediaAssets(resolvedPayload.mediaAssets);
        cmsRevisionRef.current = draftRevision;
        setCmsRevision(draftRevision);
        if (isAdmin && (!hasValidDraft || migratedLegacyPatches)) {
          // Seed the first draft from the current published snapshot or the
          // built-in platform defaults, without publishing automatically.
          setCmsDirty(true);
        }
        setCmsStatus("saved");
        setCmsStatusMessage("");
      } catch (error) {
        if (!active) return;
        setCmsStatus("error");
        setCmsStatusMessage(
          error instanceof Error ? error.message : "تعذر تحميل محتوى المنصة من الخادم."
        );
      } finally {
        if (active) setCmsLoadReady(true);
      }
    };

    void loadContent();
    return () => {
      active = false;
    };
  }, [session.uid, session.idToken, isAdmin]);

  useEffect(() => {
    if (!cmsLoadReady || !isAdmin || !cmsDirty) return;
    let active = true;
    setCmsStatus("saving");
    const editVersion = cmsEditVersionRef.current;
    const expectedRevision = cmsRevisionRef.current;
    const timer = window.setTimeout(() => {
      saveRecoveryCmsDraft(session, { schemaVersion: 3, content: adminContent, visualPatches, siteConfig, interfaceCopy, mediaAssets }, adminContent.centers.map((center) => center.id), expectedRevision)
        .then((result) => {
          if (!active) return;
          cmsRevisionRef.current = result.revision;
          setCmsRevision(result.revision);
          if (editVersion === cmsEditVersionRef.current) {
            setCmsDirty(false);
            try { localStorage.removeItem(LEGACY_VISUAL_PATCH_KEY); } catch { /* optional legacy cleanup */ }
          }
          setCmsStatus("saved");
          setCmsStatusMessage("");
        })
        .catch((error: unknown) => {
          if (!active) return;
          setCmsStatus("error");
          setCmsStatusMessage(
            error instanceof Error ? error.message : "تعذر حفظ مسودة المحتوى في Firebase."
          );
        });
    }, 650);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [adminContent, visualPatches, siteConfig, interfaceCopy, mediaAssets, cmsDirty, cmsLoadReady, isAdmin, session.uid, session.idToken]);

  const handleRestoreCmsVersion = async (versionId: string): Promise<boolean> => {
    if (!isAdmin || !cmsLoadReady) return false;
    try {
      const restored = await restoreRecoveryCmsVersion(session, versionId, cmsRevisionRef.current);
      const snapshot = await loadRecoveryCmsState(session, "draft");
      const payload = unpackRecoveryCmsPayload(snapshot.payload);
      const normalizedContent = normalizeAdminContent(payload.content);
      if (!normalizedContent) return false;
      cmsEditVersionRef.current += 1;
      setAdminContent(normalizedContent);
      setVisualPatches(payload.visualPatches);
      setSiteConfig(payload.siteConfig);
      setInterfaceCopy(payload.interfaceCopy);
      setMediaAssets(payload.mediaAssets);
      cmsRevisionRef.current = restored.revision;
      setCmsRevision(restored.revision);
      setCmsDirty(false);
      setCmsStatus("saved");
      setCmsStatusMessage("");
      return true;
    } catch (error) {
      setCmsStatus("error");
      setCmsStatusMessage(error instanceof Error ? error.message : "تعذرت استعادة إصدار CMS.");
      return false;
    }
  };

  const handlePublishCms = async (): Promise<boolean> => {
    if (!isAdmin || !cmsLoadReady) return false;
    try {
      if (cmsDirty) {
        const saved = await saveRecoveryCmsDraft(session, { schemaVersion: 3, content: adminContent, visualPatches, siteConfig, interfaceCopy, mediaAssets }, adminContent.centers.map((center) => center.id), cmsRevisionRef.current);
        cmsRevisionRef.current = saved.revision;
        setCmsRevision(saved.revision);
        setCmsDirty(false);
      }
      const result = await publishRecoveryCmsDraft(session);
      setCmsRevision(result.revision);
      setCmsStatus("published");
      setCmsStatusMessage("");
      return true;
    } catch (error) {
      setCmsStatus("error");
      setCmsStatusMessage(
        error instanceof Error ? error.message : "تعذر نشر محتوى المنصة."
      );
      return false;
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(userMoodsStorageKey, JSON.stringify(moodEntries));
    } catch {
      // Mood entries are local-only in this phase.
    }
  }, [moodEntries, userMoodsStorageKey]);

  useEffect(() => {
    if (!progressCloudReady) return;
    setProgressCloudStatus("saving");
    const timer = window.setTimeout(() => {
      syncModuleProgress(session, completedModules)
        .then(() => {
          setProgressCloudStatus("saved");
          setProgressCloudError("");
        })
        .catch((error: unknown) => {
          setProgressCloudStatus("error");
          setProgressCloudError(
            error instanceof Error ? error.message : "تعذر حفظ التقدم في قاعدة البيانات."
          );
        });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [completedModules, progressCloudReady, session]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false);
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const totalModules = useMemo(
    () => programs.reduce((acc, p) => acc + p.modules.length, 0),
    [programs]
  );
  const validModuleIds = useMemo(
    () => new Set(programs.flatMap((program) => program.modules.map((module) => module.id))),
    [programs]
  );
  const completedModuleCount = completedModules.filter((id) => validModuleIds.has(id)).length;
  const progressPercent = totalModules > 0
    ? Math.min(100, Math.round((completedModuleCount / totalModules) * 100))
    : 0;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleModule = (moduleId: string) => {
    if (!progressCloudReady) return;
    setCompletedModules((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  };

  const handleUpdatePrefs = (patch: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleAddMood = (mood: MoodEntry["mood"], note: string) => {
    const entry: MoodEntry = {
      id: `mood-${Date.now()}`,
      date: new Date().toLocaleDateString(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-US"),
      mood,
      note,
    };
    setMoodEntries((prev) => [entry, ...prev]);
  };

  const navigate = (nextRoute: NavRoute) => {
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Live header search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; title: string; subtitle: string; onSelect: () => void }[] = [];

    programs.forEach((p) => {
      if (
        p.title.ar.toLowerCase().includes(q) ||
        p.title.fr.toLowerCase().includes(q) ||
        p.title.en.toLowerCase().includes(q) ||
        p.subtitle.ar.toLowerCase().includes(q)
      ) {
        results.push({
          id: `p-${p.id}`,
          title: t(p.title, lang),
          subtitle: t(interfaceCopy.nav.programs, lang),
          onSelect: () => {
            setActiveProgramId(p.id);
            navigate("programs");
            setSearchFocused(false);
          },
        });
      }
    });

    centers.forEach((c) => {
      if (
        c.name.ar.toLowerCase().includes(q) ||
        c.name.fr.toLowerCase().includes(q) ||
        c.wilaya.ar.toLowerCase().includes(q) ||
        c.wilaya.fr.toLowerCase().includes(q) ||
        c.wilaya.en.toLowerCase().includes(q)
      ) {
        results.push({
          id: `c-${c.id}`,
          title: t(c.name, lang),
          subtitle: t(c.wilaya, lang),
          onSelect: () => {
            setSelectedCenterId(c.id);
            navigate("centers");
            setSearchFocused(false);
          },
        });
      }
    });

    services.forEach((s) => {
      if (
        s.title.ar.toLowerCase().includes(q) ||
        s.title.fr.toLowerCase().includes(q) ||
        s.title.en.toLowerCase().includes(q)
      ) {
        results.push({
          id: `s-${s.id}`,
          title: t(s.title, lang),
          subtitle: t(interfaceCopy.nav.services, lang),
          onSelect: () => {
            navigate("services");
            setSearchFocused(false);
          },
        });
      }
    });

    return results.slice(0, 6);
  }, [searchQuery, lang, programs, centers, services, interfaceCopy]);

  // Display order in RTL: life (rightmost) -> mental -> relapse -> family (leftmost next to 70% ring)
  const orderedDashboardPrograms = useMemo(() => {
    const order = ["life", "mental", "relapse", "family"];
    const preferred = order
      .map((id) => programs.find((program) => program.id === id))
      .filter((item): item is RecoveryProgram => Boolean(item));
    const additional = programs.filter((program) => !order.includes(program.id));
    return [...preferred, ...additional];
  }, [programs]);

  const navItems: { key: NavRoute; label: string; icon: React.ReactNode }[] = [
    { key: "home", label: t(interfaceCopy.nav.home, lang), icon: <Home className="w-[18px] h-[18px]" /> },
    { key: "about", label: lang === "ar" ? "عن المنصة" : lang === "fr" ? "À propos" : "About", icon: <Info className="w-[18px] h-[18px]" /> },
    { key: "events", label: lang === "ar" ? "الفعاليات" : lang === "fr" ? "Événements" : "Events", icon: <CalendarDays className="w-[18px] h-[18px]" /> },
    { key: "gallery", label: lang === "ar" ? "المعرض" : lang === "fr" ? "Galerie" : "Gallery", icon: <Images className="w-[18px] h-[18px]" /> },
    { key: "surveys", label: lang === "ar" ? "الاستبيانات" : lang === "fr" ? "Enquêtes" : "Surveys", icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    {
      key: "programs",
      label: t(interfaceCopy.nav.programs, lang),
      icon: <LayoutGrid className="w-[18px] h-[18px]" />,
    },
    {
      key: "centers",
      label: t(interfaceCopy.nav.centers, lang),
      icon: <MapPin className="w-[18px] h-[18px]" />,
    },
    {
      key: "support",
      label: t(interfaceCopy.nav.support, lang),
      icon: <Heart className="w-[18px] h-[18px]" />,
    },
    {
      key: "services",
      label: t(interfaceCopy.nav.services, lang),
      icon: <BookOpen className="w-[18px] h-[18px]" />,
    },
    {
      key: "svg-studio",
      label: t(interfaceCopy.nav.svgStudio, lang),
      icon: <Layers className="w-[18px] h-[18px]" />,
    },
    {
      key: "settings",
      label: t(interfaceCopy.nav.settings, lang),
      icon: <Settings className="w-[18px] h-[18px]" />,
    },
    {
      key: "help",
      label: t(interfaceCopy.nav.help, lang),
      icon: <Headphones className="w-[18px] h-[18px]" />,
    },
  ];
  if (accountRole === "specialist") {
    navItems.push({
      key: "specialist",
      label: lang === "ar" ? "لوحة المختص" : lang === "fr" ? "Espace spécialiste" : "Specialist workspace",
      icon: <ShieldCheck className="w-[18px] h-[18px]" />,
    });
  }

  const activeSlide = interfaceCopy.heroSlides[heroIndex];
  const activeNews = newsArticles[newsIndex] || newsArticles[0] || NEWS_ARTICLES[0];
  const DirectionalChevron = isRtl ? ChevronLeft : ChevronRight;
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#F7FBFC] border-s border-[#DCE8E8]">
      <div className="pt-5 px-3.5">
        {/* User Greeting Block */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="relative">
            <div
              role="img"
              aria-label={prefs.displayName}
              className="w-[74px] h-[74px] rounded-full border-[3px] border-white shadow-sm bg-[#DAE9F2] text-[#0D6241] flex items-center justify-center text-[28px] font-extrabold"
            >
              {prefs.displayName.trim().charAt(0) || "م"}
            </div>
            <span
              className="absolute bottom-0 end-0.5 w-6 h-6 rounded-full bg-[#17904B] border-2 border-white flex items-center justify-center text-white"
              aria-hidden="true"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </div>
          <p className="text-[13px] font-semibold text-[#0C5A3B] mt-2.5 leading-tight">
            {t(interfaceCopy.welcomeGreeting, lang)}
          </p>
          <p className="text-[15px] font-extrabold text-[#0A4A31] mt-0.5 leading-tight">
            {prefs.anonymousMode
              ? lang === "ar"
                ? "عضو مسجل"
                : lang === "fr"
                ? "Membre"
                : "Member"
              : prefs.displayName}
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = route === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-[13.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#17904B] text-white shadow-[0_6px_14px_-4px_rgba(23,144,75,0.45)]"
                    : "text-[#0C2B3C] hover:bg-[#EAF3F2] hover:text-[#095234]"
                }`}
              >
                <span className={isActive ? "text-white" : "text-[#0D2E3F]"}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout Action */}
        <div className="mt-3 pt-3 border-t border-[#DCE8E8]">
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-[13.5px] font-bold text-[#0C2B3C] hover:bg-[#FDF2F2] hover:text-[#9B2C2C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>{t(interfaceCopy.nav.logout, lang)}</span>
          </button>
        </div>
      </div>

      {/* Bottom 24/7 Helpline Card + Algiers Skyline */}
      <div className="mt-5">
        <div className="px-3.5 mb-2">
          <button
            type="button"
            onClick={() => navigate("help")}
            className="w-full rounded-[16px] bg-[#E8F2F4] hover:bg-[#DCECEF] border border-[#D4E6EA] px-3 py-4 text-center transition-colors cursor-pointer"
          >
            <Headphones className="w-8 h-8 text-[#0F6E42] mx-auto mb-1.5" strokeWidth={2.1} />
            <div className="text-[13px] font-bold text-[#0C2B3C] leading-snug">
              {t(interfaceCopy.helplineTitle, lang)}
            </div>
            <div className="text-[17px] font-extrabold text-[#0A5234] tabular-nums leading-tight my-0.5">
              24/7
            </div>
            <div className="text-[11.5px] text-[#355260] font-medium">
              {t(interfaceCopy.helplineSubtitle, lang)}
            </div>
          </button>
        </div>
        <AlgiersSkylineSilhouette />
      </div>
    </div>
  );

  // Module checklist status derived live from completedModules count
  const step1Done = completedModuleCount >= 2;
  const step2Done = completedModuleCount >= 5;
  const step3Done = completedModuleCount >= 9;

  return (
    <div className="min-h-screen flex bg-transparent text-[#0C2B3C]">
      {/* Desktop Fixed Sidebar (renders on RIGHT in RTL, LEFT in LTR) */}
      <aside className="hidden lg:block w-[216px] xl:w-[228px] shrink-0 sticky top-0 h-screen overflow-y-auto z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#092230]/40 backdrop-blur-[2px] flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[260px] max-w-[82vw] h-full shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 end-3 p-1.5 rounded-lg bg-white/90 text-[#0C2B3C] z-10 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#F4F9FA]/95 backdrop-blur-sm border-b border-[#DCE8E8]/80 px-4 md:px-6 xl:px-7 py-3">
          <div className="flex items-center justify-between gap-4 max-w-[1380px] mx-auto">
            {/* Start Zone (RIGHT in RTL): Mobile menu + Language switcher + Notifications */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white border border-[#DCE8E7] text-[#0C2B3C] cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Language Switcher Pill */}
              <div className="relative" ref={langRef}>
                <button
                  type="button"
                  onClick={() => setLangMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#DCE7E8] hover:border-[#B5CFCC] text-[13px] font-bold text-[#0C2B3C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <AlgeriaFlagIcon className="w-5 h-5 shrink-0" />
                  <span className="hidden sm:inline">
                    {lang === "ar" ? "العربية" : lang === "fr" ? "Français" : "English"}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#4B6472]" />
                </button>
                {langMenuOpen && (
                  <div className="absolute top-full mt-2 start-0 w-36 bg-white rounded-2xl border border-[#DCE8E7] shadow-lg p-1.5 z-40">
                    {(
                      [
                        { code: "ar", label: "العربية" },
                        { code: "fr", label: "Français" },
                        { code: "en", label: "English" },
                      ] as { code: Language; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          handleUpdatePrefs({ language: opt.code });
                          setLangMenuOpen(false);
                        }}
                        className={`w-full text-start px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                          lang === opt.code
                            ? "bg-[#E6F4EC] text-[#0D6241]"
                            : "text-[#0C2B3C] hover:bg-[#F3F8F8]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative p-2 rounded-full hover:bg-white border border-transparent hover:border-[#DCE8E7] text-[#0C2B3C] transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-[21px] h-[21px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10.5px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute top-full mt-2 start-0 w-72 bg-white rounded-2xl border border-[#DCE8E7] shadow-lg overflow-hidden z-40">
                    <div className="px-4 py-2.5 bg-[#F4F9F8] border-b border-[#E3EEED] flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0C2B3C]">
                        {lang === "ar" ? "الإشعارات" : "Notifications"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                        }
                        className="text-[11px] font-semibold text-[#17904B] hover:underline cursor-pointer"
                      >
                        {lang === "ar" ? "قراءة الكل" : "Mark read"}
                      </button>
                    </div>
                    <div className="divide-y divide-[#EDF4F3]">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifications((prev) =>
                              prev.map((item) =>
                                item.id === n.id ? { ...item, read: true } : item
                              )
                            );
                            navigate(n.route);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-start px-4 py-3 hover:bg-[#F5FAF8] cursor-pointer ${
                            n.read ? "opacity-75" : "bg-[#FAFDFB]"
                          }`}
                        >
                          <div className="text-xs font-bold text-[#0C2B3C]">
                            {t(n.title, lang)}
                          </div>
                          <div className="text-[11px] text-[#647E8B] mt-0.5">
                            {t(n.time, lang)}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Center Zone: Pill Search Bar */}
            <div className="relative flex-1 max-w-[390px] hidden sm:block" ref={searchRef}>
              <Search className="w-[18px] h-[18px] text-[#355260] absolute top-1/2 -translate-y-1/2 end-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={t(interfaceCopy.searchPlaceholder, lang)}
                className="w-full rounded-full bg-[#EDF3F6] border border-[#D9E5E8] focus:bg-white focus:border-[#17904B] py-2 ps-4 pe-11 text-[13.5px] text-[#0C2B3C] placeholder:text-[#5B7482] transition-colors"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute top-full mt-2 inset-x-0 bg-white rounded-2xl border border-[#DCE8E7] shadow-lg overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-[#647E8B]">
                      {lang === "ar" ? "لا توجد نتائج مطابقة" : "No matching results"}
                    </div>
                  ) : (
                    searchResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={res.onSelect}
                        className="w-full text-start px-4 py-2.5 hover:bg-[#F2F8F5] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-[#0C2B3C] truncate">
                          {res.title}
                        </span>
                        <span className="text-[11px] text-[#0D6241] shrink-0">{res.subtitle}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* End Zone (LEFT in RTL): Recovery DZ Brand Logo matching screenshot */}
            <button
              type="button"
              onClick={() => {
                navigate("home");
                if (!isAdmin) return;
                const now = Date.now();
                if (now - adminLogoTap.current.lastAt > 1800) {
                  adminLogoTap.current = { count: 1, lastAt: now };
                  return;
                }
                adminLogoTap.current = { count: adminLogoTap.current.count + 1, lastAt: now };
                if (adminLogoTap.current.count >= 3) {
                  adminLogoTap.current = { count: 0, lastAt: 0 };
                  setAdminOpen(true);
                }
              }}
              aria-label="Recovery DZ home. Administrators can triple-click to open editing."
              className="flex items-center gap-2.5 shrink-0 cursor-pointer text-start"
              dir="ltr"
            >
              <RecoveryLogoMark className="w-11 h-10 sm:w-12 sm:h-11 shrink-0" />
              <div className="leading-none">
                <div className="text-[20px] sm:text-[25px] font-extrabold tracking-tight text-[#085234] whitespace-nowrap">
                  {siteConfig.brandName}
                </div>
                <div className="text-[10.5px] sm:text-[11.5px] font-bold text-[#0F5C3C] mt-0.5 text-center whitespace-nowrap">
                  {t(interfaceCopy.brandTagline, lang)}
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 px-4 md:px-6 xl:px-7 py-4 md:py-5 max-w-[1380px] w-full mx-auto space-y-5">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 px-1 text-[11px] text-[#587079]"
          >
            <span title={progressCloudError || undefined}>
              {lang === "ar"
                ? progressCloudStatus === "loading"
                  ? "جارٍ تحميل تقدمك من الحساب..."
                  : progressCloudStatus === "saving"
                  ? "جارٍ مزامنة تقدمك مع حسابك..."
                  : progressCloudStatus === "error"
                  ? "تعذرت مزامنة التقدم السحابي."
                  : "تقدمك محفوظ في حسابك."
                : lang === "fr"
                ? progressCloudStatus === "loading"
                  ? "Chargement de votre progression..."
                  : progressCloudStatus === "saving"
                  ? "Synchronisation de votre progression..."
                  : progressCloudStatus === "error"
                  ? "La synchronisation est indisponible."
                  : "Votre progression est enregistrée."
                : progressCloudStatus === "loading"
                ? "Loading your account progress..."
                : progressCloudStatus === "saving"
                ? "Syncing your progress..."
                : progressCloudStatus === "error"
                ? "Cloud progress sync failed."
                : "Your progress is saved to your account."}
            </span>
            {progressCloudStatus === "error" && (
              <button
                type="button"
                onClick={() => {
                  if (progressCloudReady) {
                    setProgressCloudStatus("saving");
                    syncModuleProgress(session, completedModules)
                      .then(() => {
                        setProgressCloudStatus("saved");
                        setProgressCloudError("");
                      })
                      .catch((error: unknown) => {
                        setProgressCloudStatus("error");
                        setProgressCloudError(
                          error instanceof Error ? error.message : "تعذر حفظ التقدم."
                        );
                      });
                  } else {
                    setProgressReloadKey((value) => value + 1);
                  }
                }}
                className="shrink-0 font-bold text-[#0D6241] hover:underline"
              >
                {lang === "ar" ? "إعادة المحاولة" : lang === "fr" ? "Réessayer" : "Retry"}
              </button>
            )}
          </div>
          {route === "home" && (
            <div className="flex flex-col gap-5 animate-gentle-in">
              {/* HERO BANNER */}
              <section hidden={!isHomeSectionEnabled("hero")} style={{ order: homeSectionOrder("hero") }} className="relative rounded-[22px] overflow-hidden border border-[#D4E4E2] shadow-[0_6px_24px_-8px_rgba(9,64,43,0.10)] min-h-[250px] md:min-h-[275px] flex items-center">
                {/* Background photo positioned on the left */}
                <img
                  src={siteConfig.heroImage || HERO_BANNER_IMAGE}
                  alt="Peaceful coastal horizon overlooking Algiers at sunrise"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[22%_center]"
                />
                {/* Soft airy misty scrim keeping the left photo luminous while guaranteeing high contrast for emerald Arabic copy */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: isRtl
                      ? "linear-gradient(90deg, rgba(226,241,246,0.12) 0%, rgba(226,241,246,0.28) 28%, rgba(226,243,242,0.88) 52%, rgba(219,239,236,0.96) 100%)"
                      : "linear-gradient(270deg, rgba(226,241,246,0.12) 0%, rgba(226,241,246,0.28) 28%, rgba(226,243,242,0.88) 52%, rgba(219,239,236,0.96) 100%)",
                  }}
                />
                {/* Botanical green leaves accent tucked into bottom-right */}
                <div className="hidden md:block absolute bottom-0 end-0 pointer-events-none">
                  <HeroBotanicalOverlay />
                </div>

                {/* Text Content positioned cleanly on the RIGHT side in RTL (LEFT in LTR) */}
                <div className="relative z-10 w-full px-6 sm:px-10 md:px-12 py-8 flex flex-col md:items-start items-center text-center md:text-start">
                  <div className="max-w-[540px] md:ms-6">
                    <h1 className="text-[28px] sm:text-[34px] xl:text-[38px] font-extrabold text-[#085234] leading-[1.22] text-balance">
                      {t(activeSlide.headlineLine1, lang)}
                      <br />
                      {t(activeSlide.headlineLine2, lang)}
                    </h1>
                    <p className="mt-3 text-[14.5px] sm:text-[15.5px] font-semibold text-[#113D31] leading-relaxed">
                      {t(activeSlide.descriptionLine1, lang)}
                      <br className="hidden sm:block" />{" "}
                      {t(activeSlide.descriptionLine2, lang)}
                    </p>
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => navigate(activeSlide.route)}
                        className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#0C5E3A] hover:bg-[#094A2E] text-white font-bold text-[15px] shadow-[0_8px_18px_-6px_rgba(12,94,58,0.55)] transition-all cursor-pointer whitespace-nowrap"
                      >
                        <DirectionalChevron className="w-4 h-4 stroke-[2.6]" />
                        <span>{t(activeSlide.cta, lang)}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Carousel Dots */}
                <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
                  {interfaceCopy.heroSlides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        heroIndex === idx ? "w-2.5 bg-white shadow-sm" : "w-2.5 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
              </section>

              {/* MIDDLE SECTION: لوحة التحكم الخاصة بك */}
              <section hidden={!isHomeSectionEnabled("dashboard")} style={{ order: homeSectionOrder("dashboard") }} className="surface-card rounded-[22px] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-4 px-1">
                  <div className="flex items-center gap-2 text-[#095234]">
                    <BarChart3 className="w-5 h-5 stroke-[2.5]" />
                    <h2 className="text-[18px] font-extrabold text-[#0A4A31]">
                      {t(interfaceCopy.dashboardHeading, lang)}
                    </h2>
                  </div>
                </div>

                {/* 5-card grid matching screenshot: 4 pastel program cards on the right + wide 70% journey ring card on the left */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-stretch">
                  {orderedDashboardPrograms.map((prog) => (
                    <div
                      key={prog.id}
                      onClick={() => {
                        setActiveProgramId(prog.id);
                        navigate("programs");
                      }}
                      style={{
                        backgroundColor: prog.cardBg,
                        borderColor: prog.borderColor,
                      }}
                      className="lg:col-span-2 rounded-[18px] border px-3.5 py-5 flex flex-col items-center text-center justify-between gap-3 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                    >
                      <div className="flex flex-col items-center gap-2.5">
                        <ProgramCardIcon id={prog.id} color={prog.iconColor} />
                        <div>
                          <h3
                            className="font-extrabold text-[15px] leading-snug"
                            style={{ color: prog.accentText }}
                          >
                            {t(prog.title, lang)}
                          </h3>
                          <p className="text-[12px] font-semibold text-[#314F5C] mt-1">
                            {t(prog.subtitle, lang)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        style={{
                          backgroundColor: prog.btnBg,
                          color: prog.accentText,
                        }}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t(interfaceCopy.startProgram, lang)}</span>
                        <DirectionalChevron className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {/* Wide Recovery Progress Summary Card (LEFT in RTL matching screenshot) */}
                  <div className="sm:col-span-2 lg:col-span-4 rounded-[18px] bg-[#E8F5ED] border border-[#CFE6D8] px-5 py-4 flex items-center justify-between gap-4">
                    <div className="flex flex-col items-start gap-2.5 min-w-0">
                      <h3 className="text-[17px] font-extrabold text-[#0C2B3C] leading-snug">
                        {t(interfaceCopy.journeyTitle, lang)}
                      </h3>
                      <div className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#145839]">
                        <TrendingUp className="w-4 h-4 text-[#17904B] shrink-0" />
                        <span>{t(interfaceCopy.journeyOnTrack, lang)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate("programs")}
                        className="mt-1 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#17904B] hover:bg-[#12783E] text-white text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t(interfaceCopy.journeyDetails, lang)}</span>
                        <DirectionalArrow className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <ProgressRing
                      percentage={progressPercent}
                      size={122}
                      strokeWidth={11}
                      id="hero-journey-ring"
                    />
                  </div>
                </div>
              </section>

              {/* BOTTOM 3 FEATURE CARDS (with dark emerald header bands matching screenshot) */}
              <section hidden={!isHomeSectionEnabled("features")} style={{ order: homeSectionOrder("features") }} className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                {/* 1. Right in RTL: دليل مراكز العلاج والمرافقة */}
                <div className="surface-card rounded-[20px] overflow-hidden flex flex-col">
                  <div className="bg-[#0D6241] text-white px-5 py-3 flex items-center gap-2 font-bold text-[15.5px]">
                    <MapPin className="w-5 h-5 shrink-0" />
                    <span className="truncate">{t(interfaceCopy.centersCardTitle, lang)}</span>
                  </div>
                  <div className="p-5 flex-1 flex items-center justify-between gap-3 bg-[#F4FAF9]">
                    <div className="flex flex-col items-start gap-4 max-w-[190px]">
                      <p className="text-[15px] font-extrabold text-[#0C2B3C] leading-relaxed">
                        {t(interfaceCopy.centersCardHeadline, lang)}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate("centers")}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#D1ECD9] hover:bg-[#BCE3C8] text-[#0D4F2E] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t(interfaceCopy.searchNow, lang)}</span>
                        <DirectionalChevron className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="shrink-0 flex-1 flex justify-end">
                      <AlgeriaMapSvg
                        centers={centers}
                        compact
                        onSelectCenter={(center) => {
                          setSelectedCenterId(center.id);
                          navigate("centers");
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Center: نسبة التقدم في برنامجك */}
                <div className="surface-card rounded-[20px] overflow-hidden flex flex-col">
                  <div className="bg-[#0D6241] text-white px-5 py-3 flex items-center gap-2 font-bold text-[15.5px]">
                    <BarChart3 className="w-5 h-5 shrink-0" />
                    <span className="truncate">{t(interfaceCopy.programProgress, lang)}</span>
                  </div>
                  <div className="p-5 flex-1 flex items-center justify-between gap-4 bg-[#F7FBFA]">
                    <ul className="space-y-3 text-[13.5px] font-bold text-[#0C2B3C]">
                      {[
                        { label: interfaceCopy.moduleSteps[0], done: step1Done },
                        { label: interfaceCopy.moduleSteps[1], done: step2Done },
                        { label: interfaceCopy.moduleSteps[2], done: step3Done },
                      ].map((step, i) => (
                        <li key={i} className="flex items-center gap-2.5">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 ${
                              step.done
                                ? "bg-[#17904B] border-[#17904B] text-white"
                                : "border-[#17904B] bg-white"
                            }`}
                          >
                            {step.done && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span>{t(step.label, lang)}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-col items-center gap-2.5 shrink-0">
                      <ProgressRing
                        percentage={progressPercent}
                        size={104}
                        strokeWidth={9}
                        id="bottom-progress-ring"
                      />
                      <button
                        type="button"
                        onClick={() => navigate("programs")}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#D1ECD9] hover:bg-[#BCE3C8] text-[#0D4F2E] text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t(interfaceCopy.journeyDetails, lang)}</span>
                        <DirectionalArrow className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. Left in RTL: آخر المستجدات */}
                <div className="surface-card rounded-[20px] overflow-hidden flex flex-col">
                  <div className="bg-[#0D6241] text-white px-5 py-3 flex items-center gap-2 font-bold text-[15.5px]">
                    <Megaphone className="w-5 h-5 shrink-0" />
                    <span className="truncate">{t(interfaceCopy.latestUpdates, lang)}</span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between bg-[#F7FBFA]">
                    <div
                      onClick={() => setActiveNewsModal(activeNews)}
                      className="flex items-center gap-3.5 cursor-pointer group"
                    >
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[15.5px] font-extrabold text-[#0C2B3C] leading-snug group-hover:text-[#0D6241] transition-colors">
                          {t(activeNews.title, lang)}
                        </h3>
                        <p className="text-[12.5px] text-[#4B6472] mt-1.5 leading-relaxed">
                          {t(activeNews.subtitle, lang)}
                        </p>
                      </div>
                      <img
                        src={activeNews.image}
                        alt={t(activeNews.title, lang)}
                        referrerPolicy="no-referrer"
                        className="w-[104px] h-[78px] rounded-[12px] object-cover shrink-0 border border-[#DCE8E7]"
                      />
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-2">
                      <div className="flex items-center gap-1.5">
                        {newsArticles.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setNewsIndex(idx)}
                            aria-label={`News ${idx + 1}`}
                            className={`h-2 w-2 rounded-full transition-colors cursor-pointer ${
                              newsIndex === idx ? "bg-[#0D6241]" : "bg-[#C7D7D5]"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewsModalOpen(true)}
                        className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#0D6241] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <DirectionalChevron className="w-3.5 h-3.5" />
                        <span>{t(interfaceCopy.viewAll, lang)}</span>
                        <DirectionalArrow className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {route === "about" && <ManagedAboutView pages={adminContent.pages} language={lang} />}
          {route === "events" && <ManagedEventsView events={adminContent.events} language={lang} />}
          {route === "gallery" && <ManagedGalleryView items={adminContent.gallery} language={lang} />}
          {route === "surveys" && <ManagedSurveysView surveys={adminContent.surveys} language={lang} />}

          {route === "programs" && (
            <ProgramsView
              programs={programs}
              language={lang}
              activeProgramId={activeProgramId}
              onSelectProgram={setActiveProgramId}
              completedModules={completedModules}
              onToggleModule={toggleModule}
              moodEntries={moodEntries}
              onAddMoodEntry={handleAddMood}
            />
          )}

          {route === "centers" && (
            <CentersView
              language={lang}
              initialSelectedId={selectedCenterId}
              centers={centers}
              accessToken={session.idToken}
            />
          )}

          {route === "support" && (
            <SupportView
              language={lang}
              accessToken={session.idToken}
              onBrowseCenters={() => navigate("centers")}
            />
          )}

          {route === "specialist" && accountRole === "specialist" && (
            <SpecialistInbox accessToken={session.idToken} language={lang} />
          )}

          {route === "services" && <ServicesView language={lang} services={services} />}

          {route === "svg-studio" && <EditableSvgStudio language={lang} />}

          {route === "settings" && (
            <SettingsView
              prefs={prefs}
              onUpdatePrefs={handleUpdatePrefs}
              onResetProgress={() => {
                if (progressCloudReady) setCompletedModules([]);
              }}
            />
          )}

          {route === "help" && <HelpView language={lang} faqs={faqs} />}

          {/* TRUST FOOTER STRIP matching screenshot */}
          <footer className="relative rounded-[18px] bg-[#E8F2F1] border border-[#D4E4E2] overflow-hidden min-h-[78px] flex items-center mt-2">
            {/* Flowing Algerian Flag Wave on start corner (RIGHT in RTL) */}
            <div className="hidden md:block absolute top-0 bottom-0 start-0 pointer-events-none">
              <FooterAlgerianWave />
            </div>

            <div className="relative z-10 w-full px-5 md:ps-[190px] xl:ps-[220px] md:pe-6 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
              <div className="flex items-center justify-center gap-2.5 text-center sm:text-start">
                <Heart className="w-6 h-6 text-[#0A5234] shrink-0" />
                <span className="text-[12.5px] font-bold text-[#0C2B3C] leading-snug">
                  {t(interfaceCopy.trustFooter.socialSupport, lang)}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2.5 text-center sm:text-start lg:border-s lg:border-[#C2D7D3] lg:ps-4">
                <Lock className="w-6 h-6 text-[#0A5234] shrink-0" />
                <span className="text-[12.5px] font-bold text-[#0C2B3C] leading-snug">
                  {t(interfaceCopy.trustFooter.privacy, lang)}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2.5 text-center sm:text-start lg:border-s lg:border-[#C2D7D3] lg:ps-4">
                <Users className="w-6 h-6 text-[#0A5234] shrink-0" />
                <span className="text-[12.5px] font-bold text-[#0C2B3C] leading-snug">
                  {t(interfaceCopy.trustFooter.specialistCare, lang)}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 lg:border-s lg:border-[#C2D7D3] lg:ps-4">
                <HeartLineMark className="w-11 h-9 shrink-0" />
                <span className="text-[16px] font-extrabold text-[#0A4F34] whitespace-nowrap">
                  {t(interfaceCopy.trustFooter.chooseLife, lang)}
                </span>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* News List Modal */}
      {newsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#092230]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setNewsModalOpen(false)}
        >
          <div
            className="bg-white rounded-[22px] max-w-xl w-full max-h-[82vh] overflow-y-auto p-6 border border-[#DCE8E7] shadow-xl animate-gentle-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5EFEF] pb-3">
              <h3 className="text-lg font-extrabold text-[#0C2B3C]">
                {t(interfaceCopy.latestUpdates, lang)}
              </h3>
              <button
                type="button"
                onClick={() => setNewsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F2F7F7] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              {newsArticles.map((article) => (
                <article
                  key={article.id}
                  className="rounded-2xl bg-[#F6FBFA] border border-[#DFECEB] p-4 space-y-1.5"
                >
                  <div className="text-[11px] font-semibold text-[#0D6241]">
                    {t(article.date, lang)}
                  </div>
                  <h4 className="font-bold text-[15px] text-[#0C2B3C]">
                    {t(article.title, lang)}
                  </h4>
                  <p className="text-sm text-[#4B6472] leading-relaxed">
                    {t(article.body, lang)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Single Article Modal */}
      {activeNewsModal && (
        <div
          className="fixed inset-0 z-50 bg-[#092230]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setActiveNewsModal(null)}
        >
          <div
            className="bg-white rounded-[22px] max-w-md w-full p-6 border border-[#DCE8E7] shadow-xl animate-gentle-in space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {activeNewsModal.image && (
              <img
                src={activeNewsModal.image}
                alt={t(activeNewsModal.title, lang)}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-2xl border border-[#DCE8E7]"
              />
            )}
            <div className="text-xs font-semibold text-[#0D6241]">
              {t(activeNewsModal.date, lang)}
            </div>
            <h3 className="text-lg font-extrabold text-[#0C2B3C]">
              {t(activeNewsModal.title, lang)}
            </h3>
            <p className="text-sm text-[#355260] leading-relaxed">
              {t(activeNewsModal.body, lang)}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveNewsModal(null)}
                className="px-5 py-2 rounded-xl bg-[#17904B] text-white text-sm font-semibold cursor-pointer"
              >
                {lang === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminDashboard
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onOpen={() => {
          if (isAdmin) setAdminOpen(true);
        }}
        language={lang}
        route={route}
        content={adminContent}
        visualPatches={visualPatches}
        siteConfig={siteConfig}
        onSiteConfigChange={(next) => { cmsEditVersionRef.current += 1; setSiteConfig(next); setCmsDirty(true); }}
        interfaceCopy={interfaceCopy}
        onInterfaceCopyChange={(next) => { cmsEditVersionRef.current += 1; setInterfaceCopy(next); setCmsDirty(true); }}
        mediaAssets={mediaAssets}
        onMediaAssetsChange={(next) => { cmsEditVersionRef.current += 1; setMediaAssets(next); setCmsDirty(true); }}
        onLoadVersions={() => loadRecoveryCmsVersions(session)}
        onRestoreVersion={handleRestoreCmsVersion}
        onVisualPatchesChange={(next) => {
          cmsEditVersionRef.current += 1;
          setVisualPatches(next);
          setCmsDirty(true);
        }}
        defaults={{
          programs: INITIAL_PROGRAMS,
          centers: TREATMENT_CENTERS,
          services: SERVICES_LIST,
          news: NEWS_ARTICLES,
          faqs: FAQ_ITEMS,
          pages: INITIAL_MANAGED_PAGES,
          events: INITIAL_PLATFORM_EVENTS,
          gallery: INITIAL_GALLERY_ITEMS,
          surveys: INITIAL_PLATFORM_SURVEYS,
        }}
        cmsStatus={cmsStatus}
        cmsStatusMessage={cmsStatusMessage}
        onPublish={handlePublishCms}
        onManageAppointments={() => setAdminWorkflowOpen(true)}
        onContentChange={(next) => {
          cmsEditVersionRef.current += 1;
          const normalizedContent = normalizeAdminContent(next);
          if (!normalizedContent) return;
          setAdminContent(normalizedContent);
          setCmsDirty(true);
          setActiveProgramId((current) => next.programs.some((program) => program.id === current)
            ? current
            : next.programs[0]?.id || "family");
          setNewsIndex((current) => Math.min(current, Math.max(0, next.news.length - 1)));
        }}
      />

      {isAdmin && adminWorkflowOpen && (
        <AdminAppointmentsPanel
          accessToken={session.idToken}
          language={lang}
          onClose={() => setAdminWorkflowOpen(false)}
        />
      )}

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#092230]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLogoutModalOpen(false)}
        >
          <div
            className="bg-white rounded-[22px] max-w-sm w-full p-6 border border-[#DCE8E7] shadow-xl animate-gentle-in text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F5] text-[#0D6241] flex items-center justify-center mx-auto">
              <LogOut className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0C2B3C]">
              {t(interfaceCopy.nav.logout, lang)}
            </h3>
            <p className="text-sm text-[#4B6472]">
              {lang === "ar"
                ? "هل تريد تسجيل الخروج من حسابك على هذا الجهاز؟"
                : lang === "fr"
                ? "Souhaitez-vous fermer votre session locale ?"
                : "Would you like to end this local session?"}
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#EEF5F5] text-[#4B6472] text-sm font-semibold cursor-pointer"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutModalOpen(false);
                  onSignOut();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0D6241] text-white text-sm font-semibold cursor-pointer"
              >
                {lang === "ar" ? "تأكيد" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    // Prevent a stalled Firebase session/admin lookup from keeping the app
    // permanently on the startup screen. The login gate can render while the
    // restore operation continues; a valid restored session may still apply.
    const startupFallback = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 12_000);

    restoreAuthSession()
      .then(async (restoredSession) => {
        if (!active || !restoredSession) return;
        const adminAccess = await getAdminAccess(restoredSession);
        if (!active) return;
        setIsAdmin(adminAccess);
        setSession(restoredSession);
      })
      .catch(() => {
        clearAuthSession();
      })
      .finally(() => {
        window.clearTimeout(startupFallback);
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
      window.clearTimeout(startupFallback);
    };
  }, []);

  const handleAuthenticated = async (authenticatedSession: AuthSession) => {
    const adminAccess = await getAdminAccess(authenticatedSession);
    setIsAdmin(adminAccess);
    setSession(authenticatedSession);
  };

  const handleSignOut = () => {
    clearAuthSession();
    setIsAdmin(false);
    setSession(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F3F8F7] flex items-center justify-center px-4" dir="rtl">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0D6241] text-white flex items-center justify-center animate-pulse">
            <Sprout className="w-6 h-6" />
          </div>
          <p className="mt-4 text-sm font-bold text-[#355260]">جارٍ التحقق من جلسة الدخول...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthGate onAuthenticated={handleAuthenticated} />;
  }

  return (
    <RecoveryDashboard
      key={session.uid}
      session={session}
      isAdmin={isAdmin}
      onSignOut={handleSignOut}
    />
  );
}