export type Language = "ar" | "fr" | "en";

export type NavRoute =
  | "home"
  | "about"
  | "events"
  | "gallery"
  | "surveys"
  | "programs"
  | "centers"
  | "support"
  | "services"
  | "svg-studio"
  | "settings"
  | "help"
  | "specialist";

export type LocalizedText = {
  ar: string;
  fr: string;
  en: string;
};

export interface ProgramModule {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  durationMinutes: number;
  category: "video" | "exercise" | "reading" | "reflection";
}

export interface RecoveryProgram {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  cardBg: string;
  btnBg: string;
  btnHover: string;
  iconColor: string;
  accentText: string;
  borderColor: string;
  modules: ProgramModule[];
}

export interface TreatmentCenter {
  id: string;
  name: LocalizedText;
  wilaya: LocalizedText;
  wilayaCode: string;
  address: LocalizedText;
  phone: string;
  hours: LocalizedText;
  type: "public" | "association" | "hospital";
  specialties: LocalizedText[];
  mapX: number;
  mapY: number;
}

export interface ServiceItem {
  id: string;
  category: "psychological" | "social" | "family" | "legal";
  title: LocalizedText;
  summary: LocalizedText;
  details: LocalizedText;
  eligibility: LocalizedText;
  contactLine: string;
}

export interface NewsArticle {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  body: LocalizedText;
  date: LocalizedText;
  image?: string;
}

export interface FAQItem {
  id: string;
  q: LocalizedText;
  a: LocalizedText;
}

export interface NotificationItem {
  id: string;
  title: LocalizedText;
  time: LocalizedText;
  read: boolean;
  route: NavRoute;
}

export interface UserPreferences {
  displayName: string;
  email: string;
  language: Language;
  textSize: "normal" | "large";
  notifyReminders: boolean;
  notifyUpdates: boolean;
  anonymousMode: boolean;
}

export interface MoodEntry {
  id: string;
  date: string;
  mood: "calm" | "hopeful" | "tired" | "stressed";
  note: string;
}

export interface SvgTemplate {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  svg: string;
}

export interface ManagedPage {
  id: string;
  title: LocalizedText;
  intro: LocalizedText;
  body: LocalizedText;
  image?: string;
}

export interface PlatformEvent {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  details: LocalizedText;
  date: LocalizedText;
  location: LocalizedText;
  status: "upcoming" | "past";
  image?: string;
}

export interface GalleryItem {
  id: string;
  title: LocalizedText;
  caption: LocalizedText;
  category: LocalizedText;
  image: string;
}


export type SurveyQuestionType = "short_text" | "long_text" | "single_choice" | "multiple_choice" | "rating";

export interface SurveyQuestion {
  id: string;
  type: SurveyQuestionType;
  title: LocalizedText;
  required: boolean;
  options?: LocalizedText[];
}

export interface PlatformSurvey {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  questions: SurveyQuestion[];
  active: boolean;
}
