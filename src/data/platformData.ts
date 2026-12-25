import {
  NewsArticle,
  NotificationItem,
  RecoveryProgram,
  ServiceItem,
  SvgTemplate,
  TreatmentCenter,
  LocalizedText,
  Language,
} from "../types";

const APP_ASSET_BASE = `${import.meta.env.BASE_URL}src/assets/images/`;

export const HERO_BANNER_IMAGE = `${APP_ASSET_BASE}recovery_hero_banner_1797794148307.jpg`;
export const AWARENESS_RIBBON_IMAGE = `${APP_ASSET_BASE}awareness_ribbon_hands_1797794148874.jpg`;
export const USER_AVATAR_IMAGE = `${APP_ASSET_BASE}avatar_rokia_portrait_1797794147784.jpg`;

export function t(obj: LocalizedText, lang: Language): string {
  return obj[lang] || obj.ar;
}

export const UI_COPY = {
  brandTagline: {
    ar: "معاً .. نحو تعافي مستدام",
    fr: "Ensemble .. vers un rétablissement durable",
    en: "Together .. toward lasting recovery",
  },
  searchPlaceholder: {
    ar: "ابحث عن خدمة أو محتوى...",
    fr: "Rechercher un service ou contenu...",
    en: "Search services or content...",
  },
  welcomeGreeting: {
    ar: "مرحباً بك",
    fr: "Bienvenue",
    en: "Welcome back",
  },
  nav: {
    home: { ar: "الرئيسية", fr: "Accueil", en: "Home" },
    programs: { ar: "برامجي", fr: "Mes programmes", en: "My Programs" },
    centers: {
      ar: "مراكز العلاج والمرافقة",
      fr: "Centres de soins",
      en: "Care Centers",
    },
    support: { ar: "الدعم النفسي", fr: "Soutien psy", en: "Mental Support" },
    services: {
      ar: "دليل الخدمات",
      fr: "Guide des services",
      en: "Services Guide",
    },
    svgStudio: {
      ar: "محرر الطبقات",
      fr: "Atelier SVG",
      en: "Layer Studio",
    },
    settings: { ar: "الإعدادات", fr: "Paramètres", en: "Settings" },
    help: { ar: "المساعدة", fr: "Aide", en: "Help" },
    logout: { ar: "تسجيل الخروج", fr: "Déconnexion", en: "Sign Out" },
  },
  helplineTitle: {
    ar: "مركز المساعدة",
    fr: "Centre d'aide",
    en: "Help Center",
  },
  helplineSubtitle: {
    ar: "في خدمتكم دائماً",
    fr: "Toujours à votre écoute",
    en: "Always here for you",
  },
  heroSlides: [
    {
      headlineLine1: {
        ar: "معاً .. نحو تعافي مستمر",
        fr: "Ensemble .. vers un rétablissement durable",
        en: "Together .. toward lasting recovery",
      },
      headlineLine2: {
        ar: "وحياة جديدة بلا انتكاسة",
        fr: "et une nouvelle vie sans rechute",
        en: "and a new life free from relapse",
      },
      descriptionLine1: {
        ar: "منصة رقمية للمراقبة النفسية والإجتماعية",
        fr: "Une plateforme numérique d'accompagnement psychologique et social",
        en: "A digital platform for psychological and social care",
      },
      descriptionLine2: {
        ar: "للشباب المتعافين من الإدمان على المخدرات وأسرهم",
        fr: "pour les jeunes en rétablissement et leurs familles",
        en: "for young people in recovery and their families",
      },
      cta: {
        ar: "ابدأ رحلتك الآن",
        fr: "Commencer votre parcours",
        en: "Start your journey",
      },
      route: "programs" as const,
    },
    {
      headlineLine1: {
        ar: "مرافقة متخصصة وسرية",
        fr: "Un suivi spécialisé et confidentiel",
        en: "Specialized & confidential care",
      },
      headlineLine2: {
        ar: "على مقربة منك في كل ولاية",
        fr: "proche de vous dans chaque wilaya",
        en: "close to you in every wilaya",
      },
      descriptionLine1: {
        ar: "دليل شامل لمراكز العلاج الوسيطة والجمعيات المعتمدة",
        fr: "Un annuaire complet des centres de soins et associations agréées",
        en: "A full directory of care centers and certified associations",
      },
      descriptionLine2: {
        ar: "للوصول السريع إلى الدعم النفسي والتوجيه الأسري",
        fr: "pour accéder rapidement au soutien psychologique et familial",
        en: "for fast access to psychological and family support",
      },
      cta: {
        ar: "استكشف المراكز",
        fr: "Explorer les centres",
        en: "Explore centers",
      },
      route: "centers" as const,
    },
  ],
  dashboardHeading: {
    ar: "لوحة التحكم الخاصة بك",
    fr: "Votre tableau de bord",
    en: "Your Recovery Dashboard",
  },
  journeyTitle: {
    ar: "رحلتك في التعافي",
    fr: "Votre parcours",
    en: "Your Recovery Journey",
  },
  journeyOnTrack: {
    ar: "أنت في الطريق الصحيح",
    fr: "Vous êtes sur la bonne voie",
    en: "You are on the right track",
  },
  journeyDetails: {
    ar: "عرض التفاصيل",
    fr: "Voir les détails",
    en: "View Details",
  },
  startProgram: {
    ar: "ابدأ البرنامج",
    fr: "Commencer",
    en: "Start Program",
  },
  latestUpdates: {
    ar: "آخر المستجدات",
    fr: "Dernières actualités",
    en: "Latest Updates",
  },
  viewAll: {
    ar: "عرض الكل",
    fr: "Voir tout",
    en: "View All",
  },
  programProgress: {
    ar: "نسبة التقدم في برنامجك",
    fr: "Progression de votre programme",
    en: "Your Program Progress",
  },
  moduleSteps: [
    { ar: "إتمام المحور الأول", fr: "Axe 1 complété", en: "Phase 1 completed" },
    { ar: "إتمام المحور الثاني", fr: "Axe 2 complété", en: "Phase 2 completed" },
    { ar: "في انتظار المحور الثالث", fr: "Axe 3 en attente", en: "Phase 3 upcoming" },
  ],
  centersCardTitle: {
    ar: "دليل مراكز العلاج والمرافقة",
    fr: "Annuaire des centres de soins",
    en: "Care Centers Directory",
  },
  centersCardHeadline: {
    ar: "ابحث عن مركز علاج أو مرافقة في ولايتك",
    fr: "Trouvez un centre de soins dans votre wilaya",
    en: "Find a treatment center in your wilaya",
  },
  searchNow: {
    ar: "ابحث الآن",
    fr: "Rechercher",
    en: "Search Now",
  },
  trustFooter: {
    chooseLife: {
      ar: "معاً .. نختار الحياة",
      fr: "Ensemble .. choisissons la vie",
      en: "Together .. we choose life",
    },
    specialistCare: {
      ar: "مرافقة متخصصة من أخصائيين نفسيين",
      fr: "Accompagnement par des psychologues spécialisés",
      en: "Guided care by licensed specialists",
    },
    privacy: {
      ar: "خصوصية وأمان لبياناتك",
      fr: "Confidentialité et sécurité de vos données",
      en: "Private and secure health records",
    },
    socialSupport: {
      ar: "دعم نفسي واجتماعي طوال رحلتك",
      fr: "Soutien psychologique et social continu",
      en: "Psychological & social support throughout",
    },
  },
};

export const INITIAL_PROGRAMS: RecoveryProgram[] = [
  {
    id: "family",
    title: {
      ar: "البرنامج النفسي الأسري",
      fr: "Programme familial",
      en: "Family Support Program",
    },
    subtitle: {
      ar: "دعم شامل للأسرة",
      fr: "Soutien complet à la famille",
      en: "Comprehensive family guidance",
    },
    description: {
      ar: "يساعد هذا البرنامج أفراد الأسرة على فهم مسار التعافي، وبناء تواصل صحي وداعم بعيداً عن اللوم والضغط النفسي.",
      fr: "Ce programme aide les familles à comprendre le rétablissement et à établir une communication bienveillante.",
      en: "Helps family members understand recovery and build calm, supportive communication without blame.",
    },
    cardBg: "#dcebfc",
    btnBg: "#c4defa",
    btnHover: "#b1d2f7",
    iconColor: "#1472c8",
    accentText: "#0d3559",
    borderColor: "#c8dff7",
    modules: [
      {
        id: "fam-1",
        title: {
          ar: "فهم طبيعة الإدمان ومراحل التعافي",
          fr: "Comprendre l'addiction et ses étapes",
          en: "Understanding recovery stages",
        },
        description: {
          ar: "نظرة علمية وإنسانية مبسطة تساعد الأسرة على التفاعل الهادئ وتفهم التغيرات المزاجية.",
          fr: "Une approche claire et humaine pour réagir avec sérénité aux changements d'humeur.",
          en: "A clear, compassionate guide for navigating emotional shifts during early recovery.",
        },
        durationMinutes: 15,
        category: "reading",
      },
      {
        id: "fam-2",
        title: {
          ar: "مهارات التواصل الإيجابي داخل البيت",
          fr: "Communication positive à la maison",
          en: "Healthy communication at home",
        },
        description: {
          ar: "تمارين عملية للاستماع الفعال والتعبير عن المشاعر دون توتر أو صدام.",
          fr: "Exercices pratiques d'écoute active et d'expression apaisée des besoins.",
          en: "Practical active listening exercises to express needs calmly.",
        },
        durationMinutes: 20,
        category: "exercise",
      },
      {
        id: "fam-3",
        title: {
          ar: "وضع حدود صحية ومرافقة متوازنة",
          fr: "Poser des limites saines",
          en: "Setting healthy boundaries",
        },
        description: {
          ar: "كيف تقدم الأسرة الدعم المستمر مع الحفاظ على توازنها النفسي اليومي.",
          fr: "Soutenir son proche tout en préservant l'équilibre psychologique du foyer.",
          en: "Supporting loved ones while preserving emotional balance for the whole family.",
        },
        durationMinutes: 18,
        category: "reflection",
      },
    ],
  },
  {
    id: "relapse",
    title: {
      ar: "الوقاية من الانتكاسة",
      fr: "Prévention de la rechute",
      en: "Relapse Prevention",
    },
    subtitle: {
      ar: "استراتيجيات فعالة",
      fr: "Stratégies concrètes",
      en: "Effective daily strategies",
    },
    description: {
      ar: "أدوات يومية مدروسة لرصد المحفزات المبكرة وإدارة الضغوط وتنفيذ خطة استجابة هادئة وسريعة.",
      fr: "Des outils quotidiens pour repérer les déclencheurs et gérer le stress efficacement.",
      en: "Practical daily tools to spot early triggers, handle stress, and follow a calm response plan.",
    },
    cardBg: "#e6f4e9",
    btnBg: "#cde9d4",
    btnHover: "#b8dfc1",
    iconColor: "#1a9a4d",
    accentText: "#0f472a",
    borderColor: "#d0e8d5",
    modules: [
      {
        id: "rel-1",
        title: {
          ar: "تحديد المحفزات البيئية والعاطفية",
          fr: "Identifier les déclencheurs",
          en: "Mapping emotional triggers",
        },
        description: {
          ar: "قائمة تفاعلية لاكتشاف المواقف أو المشاعر التي تزيد من الرغبة أو التوتر.",
          fr: "Liste guidée pour repérer les situations et émotions à risque.",
          en: "Guided reflection to notice situations or emotions that raise stress.",
        },
        durationMinutes: 15,
        category: "exercise",
      },
      {
        id: "rel-2",
        title: {
          ar: "بناء خطة الطوارئ الشخصية",
          fr: "Plan d'action personnel",
          en: "Personal safety action plan",
        },
        description: {
          ar: "تحديد ثلاث خطوات فورية وشخصين موثوقين للتواصل عند الحاجة.",
          fr: "Trois actions immédiates et deux contacts de confiance à appeler si besoin.",
          en: "Set three immediate calming steps and two trusted support contacts.",
        },
        durationMinutes: 20,
        category: "reflection",
      },
      {
        id: "rel-3",
        title: {
          ar: "ترسيخ روتين يومي متوازن",
          fr: "Ancrer une routine équilibrée",
          en: "Building a resilient routine",
        },
        description: {
          ar: "تنظيم النوم والرياضة والتواصل الاجتماعي لتقوية المناعة النفسية.",
          fr: "Sommeil, mouvement et liens sociaux pour renforcer la stabilité.",
          en: "Sleep, movement, and healthy social ties to reinforce stability.",
        },
        durationMinutes: 12,
        category: "reading",
      },
    ],
  },
  {
    id: "mental",
    title: {
      ar: "التعافي النفسي",
      fr: "Équilibre psychologique",
      en: "Psychological Recovery",
    },
    subtitle: {
      ar: "استعد لتوازنك النفسي",
      fr: "Retrouvez votre sérénité",
      en: "Restore inner balance",
    },
    description: {
      ar: "تمارين تنظيم التنفس وإدارة القلق واستعادة الثقة بالنفس خطوة بخطوة بإشراف مختصين.",
      fr: "Exercices de respiration, gestion de l'anxiété et reconstruction de l'estime de soi.",
      en: "Step-by-step breathing, anxiety management, and self-confidence recovery exercises.",
    },
    cardBg: "#eee7f8",
    btnBg: "#dcd0ef",
    btnHover: "#cdbce8",
    iconColor: "#46429e",
    accentText: "#252160",
    borderColor: "#dcd3ef",
    modules: [
      {
        id: "men-1",
        title: {
          ar: "التهدئة عبر التنفس العميق",
          fr: "Apaisement par la respiration",
          en: "Calm breathing regulation",
        },
        description: {
          ar: "جلسة موجهة لمدة 5 دقائق لتخفيف التوتر الجسدي واستعادة التركيز.",
          fr: "Séance guidée pour relâcher la tension physique et retrouver le calme.",
          en: "Guided breathing cadence to soften tension and clear the mind.",
        },
        durationMinutes: 10,
        category: "exercise",
      },
      {
        id: "men-2",
        title: {
          ar: "إعادة بناء الثقة وتقدير الذات",
          fr: "Reconstruire l'estime de soi",
          en: "Rebuilding self-confidence",
        },
        description: {
          ar: "مراجعة الإنجازات اليومية الصغيرة وتغيير الحديث الداخلي السلبي.",
          fr: "Valoriser chaque petite avancée et apaiser le dialogue intérieur.",
          en: "Recognize daily wins and replace harsh self-talk with kindness.",
        },
        durationMinutes: 18,
        category: "reflection",
      },
    ],
  },
  {
    id: "life",
    title: {
      ar: "مشروع الحياة",
      fr: "Projet de vie",
      en: "Life Project",
    },
    subtitle: {
      ar: "خطط لمستقبلك المشرق",
      fr: "Préparez un avenir serein",
      en: "Plan your brighter future",
    },
    description: {
      ar: "مسار عملي لإعادة الاندماج الدراسي والمهني والاجتماعي وتحديد أهداف قصيرة ومتوسطة المدى.",
      fr: "Un parcours concret pour la réinsertion scolaire, professionnelle et sociale.",
      en: "A practical path for educational, career, and social reintegration goals.",
    },
    cardBg: "#dbf2f1",
    btnBg: "#c1e6e4",
    btnHover: "#addcd9",
    iconColor: "#0c6e58",
    accentText: "#094638",
    borderColor: "#c7e7e5",
    modules: [
      {
        id: "lif-1",
        title: {
          ar: "تحديد القيم والأهداف المهنية",
          fr: "Définir ses objectifs personnels",
          en: "Defining personal goals",
        },
        description: {
          ar: "صياغة ثلاثة أهداف واقعية قابلة للقياس خلال الأشهر الثلاثة القادمة.",
          fr: "Formuler trois objectifs réalistes pour les trois prochains mois.",
          en: "Write down three realistic goals for the next ninety days.",
        },
        durationMinutes: 20,
        category: "reflection",
      },
      {
        id: "lif-2",
        title: {
          ar: "التكوين المهني وفرص الإدماج",
          fr: "Formation et insertion",
          en: "Training & reintegration",
        },
        description: {
          ar: "دليل مراكز التكوين المهني وبرامج الدعم الشبابي المتاحة محلياً.",
          fr: "Aperçu des formations professionnelles et dispositifs jeunesse disponibles.",
          en: "Overview of local vocational training and youth support programs.",
        },
        durationMinutes: 15,
        category: "reading",
      },
    ],
  },
];

// Default completed module IDs = 7 out of 10 => EXACTLY 70% matching the reference screenshot!
export const DEFAULT_COMPLETED_MODULES: string[] = [
  "fam-1",
  "fam-2",
  "rel-1",
  "rel-2",
  "men-1",
  "men-2",
  "lif-1",
];

export const TREATMENT_CENTERS: TreatmentCenter[] = [
  {
    id: "algiers-frantz",
    name: {
      ar: "المركز الوسيط لعلاج الإدمان – باب الواد",
      fr: "Centre Intermédiaire d'Addictologie – Bab El Oued",
      en: "Intermediate Addiction Care Center – Bab El Oued",
    },
    wilaya: { ar: "الجزائر العاصمة", fr: "Alger", en: "Algiers" },
    wilayaCode: "16",
    address: {
      ar: "شارع العقيد لطفي، باب الواد، الجزائر",
      fr: "Boulevard Colonel Lotfi, Bab El Oued, Alger",
      en: "Colonel Lotfi Blvd, Bab El Oued, Algiers",
    },
    phone: "+213 21 96 42 10",
    hours: {
      ar: "الأحد – الخميس · 08:30 – 16:30",
      fr: "Dim – Jeu · 08h30 – 16h30",
      en: "Sun – Thu · 08:30 – 16:30",
    },
    type: "public",
    specialties: [
      { ar: "متابعة نفسية", fr: "Suivi psychologique", en: "Psychological care" },
      { ar: "مرافقة أسرية", fr: "Guidance familiale", en: "Family guidance" },
      { ar: "علاج طبي متخصص", fr: "Suivi médical", en: "Medical follow-up" },
    ],
    mapX: 112,
    mapY: 36,
  },
  {
    id: "oran-cisa",
    name: {
      ar: "المركز الوسيط لعلاج الإدمان – وهران",
      fr: "Centre Intermédiaire de Soins – Oran",
      en: "Intermediate Care Center – Oran",
    },
    wilaya: { ar: "وهران", fr: "Oran", en: "Oran" },
    wilayaCode: "31",
    address: {
      ar: "حي جمال الدين، قرب المركز الاستشفائي الجامعي",
      fr: "Cité Djamel Eddine, près du CHU Oran",
      en: "Djamel Eddine District, near Oran CHU",
    },
    phone: "+213 41 24 85 19",
    hours: {
      ar: "الأحد – الخميس · 08:00 – 16:00",
      fr: "Dim – Jeu · 08h00 – 16h00",
      en: "Sun – Thu · 08:00 – 16:00",
    },
    type: "hospital",
    specialties: [
      { ar: "تشخيص ومرافقة", fr: "Diagnostic & suivi", en: "Assessment & care" },
      { ar: "مجموعات دعم", fr: "Groupes de parole", en: "Support groups" },
    ],
    mapX: 60,
    mapY: 50,
  },
  {
    id: "constantine-care",
    name: {
      ar: "مركز المرافقة النفسية والاجتماعية – قسنطينة",
      fr: "Centre d'Accompagnement – Constantine",
      en: "Support & Care Center – Constantine",
    },
    wilaya: { ar: "قسنطينة", fr: "Constantine", en: "Constantine" },
    wilayaCode: "25",
    address: {
      ar: "حي زواغي سليمان، قسنطينة",
      fr: "Cité Zouaghi Slimane, Constantine",
      en: "Zouaghi Slimane District, Constantine",
    },
    phone: "+213 31 68 14 70",
    hours: {
      ar: "الأحد – الخميس · 08:30 – 16:00",
      fr: "Dim – Jeu · 08h30 – 16h00",
      en: "Sun – Thu · 08:30 – 16:00",
    },
    type: "public",
    specialties: [
      { ar: "وقاية من الانتكاسة", fr: "Prévention rechute", en: "Relapse prevention" },
      { ar: "إدماج اجتماعي", fr: "Réinsertion sociale", en: "Social reintegration" },
    ],
    mapX: 158,
    mapY: 42,
  },
  {
    id: "setif-assoc",
    name: {
      ar: "المركز الوسيط والوقاية – سطيف",
      fr: "Centre de Prévention et de Soins – Sétif",
      en: "Prevention & Care Center – Setif",
    },
    wilaya: { ar: "سطيف", fr: "Sétif", en: "Setif" },
    wilayaCode: "19",
    address: {
      ar: "حي 1014 مسكن، سطيف",
      fr: "Cité 1014 logements, Sétif",
      en: "1014 Housing District, Setif",
    },
    phone: "+213 36 92 55 04",
    hours: {
      ar: "الأحد – الخميس · 08:30 – 15:30",
      fr: "Dim – Jeu · 08h30 – 15h30",
      en: "Sun – Thu · 08:30 – 15:30",
    },
    type: "association",
    specialties: [
      { ar: "إرشاد الشباب", fr: "Écoute jeunes", en: "Youth counseling" },
      { ar: "توجيه الأسرة", fr: "Orientation familiale", en: "Family guidance" },
    ],
    mapX: 138,
    mapY: 56,
  },
  {
    id: "ouargla-south",
    name: {
      ar: "مركز المرافقة النفسية – ورقلة",
      fr: "Centre de Suivi Psychologique – Ouargla",
      en: "Psychological Support Center – Ouargla",
    },
    wilaya: { ar: "ورقلة", fr: "Ouargla", en: "Ouargla" },
    wilayaCode: "30",
    address: {
      ar: "طريق الجامعة، ورقلة",
      fr: "Route de l'Université, Ouargla",
      en: "University Road, Ouargla",
    },
    phone: "+213 29 71 32 88",
    hours: {
      ar: "الأحد – الخميس · 08:00 – 15:00",
      fr: "Dim – Jeu · 08h00 – 15h00",
      en: "Sun – Thu · 08:00 – 15:00",
    },
    type: "public",
    specialties: [
      { ar: "استقبال سري", fr: "Accueil confidentiel", en: "Confidential intake" },
      { ar: "متابعة عن بعد", fr: "Suivi à distance", en: "Remote follow-up" },
    ],
    mapX: 146,
    mapY: 112,
  },
  {
    id: "bechar-oasis",
    name: {
      ar: "خلية الإصغاء والمرافقة – بشار",
      fr: "Cellule d'Écoute et de Suivi – Béchar",
      en: "Listening & Support Unit – Bechar",
    },
    wilaya: { ar: "بشار", fr: "Béchar", en: "Bechar" },
    wilayaCode: "08",
    address: {
      ar: "حي الدبدابة، بشار",
      fr: "Quartier Debdaba, Béchar",
      en: "Debdaba District, Bechar",
    },
    phone: "+213 49 23 11 45",
    hours: {
      ar: "الأحد – الخميس · 08:30 – 16:00",
      fr: "Dim – Jeu · 08h30 – 16h00",
      en: "Sun – Thu · 08:30 – 16:00",
    },
    type: "association",
    specialties: [
      { ar: "إصغاء مجاني", fr: "Écoute gratuite", en: "Free listening" },
      { ar: "مرافقة اجتماعية", fr: "Soutien social", en: "Social support" },
    ],
    mapX: 74,
    mapY: 108,
  },
  {
    id: "tamanrasset-care",
    name: {
      ar: "نقطة المرافقة والوقاية – تمنراست",
      fr: "Point de Prévention – Tamanrasset",
      en: "Prevention & Support Point – Tamanrasset",
    },
    wilaya: { ar: "تمنراست", fr: "Tamanrasset", en: "Tamanrasset" },
    wilayaCode: "11",
    address: {
      ar: "وسط المدينة، قرب مديرية الصحة",
      fr: "Centre-ville, près de la DSP",
      en: "City center, near Health Directorate",
    },
    phone: "+213 29 34 60 22",
    hours: {
      ar: "الأحد – الخميس · 08:00 – 15:00",
      fr: "Dim – Jeu · 08h00 – 15h00",
      en: "Sun – Thu · 08:00 – 15:00",
    },
    type: "public",
    specialties: [
      { ar: "توجيه أولي", fr: "Orientation initiale", en: "Initial triage" },
      { ar: "دعم نفسي", fr: "Soutien psychologique", en: "Mental support" },
    ],
    mapX: 122,
    mapY: 162,
  },
];

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: "srv-1",
    category: "psychological",
    title: {
      ar: "جلسات استماع فردية وسرية",
      fr: "Entretiens individuels confidentiels",
      en: "Confidential 1-on-1 counseling",
    },
    summary: {
      ar: "تواصل مباشر مع أخصائيين نفسيين لتقييم الوضع وتحديد خطة تعافٍ هادئة.",
      fr: "Échange direct avec un psychologue pour définir un plan de rétablissement serein.",
      en: "Speak directly with licensed psychologists to build a calm recovery plan.",
    },
    details: {
      ar: "تُجرى الجلسات في سرية تامة دون الحاجة للكشف عن الهوية في مرحلة الاستماع الأولى، ويمكن اختيار المتابعة الحضورية أو عبر الهاتف.",
      fr: "Les séances se déroulent en toute confidentialité, en présentiel ou par téléphone selon votre convenance.",
      en: "Sessions remain completely confidential with optional anonymous intake, available in person or by phone.",
    },
    eligibility: {
      ar: "الشباب المتعافون والأفراد الباحثون عن الدعم",
      fr: "Jeunes en rétablissement et toute personne en besoin",
      en: "Youth in recovery and anyone seeking guidance",
    },
    contactLine: "3033 / 021 96 42 10",
  },
  {
    id: "srv-2",
    category: "family",
    title: {
      ar: "مجموعات توجيه وإرشاد الأولياء",
      fr: "Groupes d'orientation pour parents",
      en: "Parent & family guidance circles",
    },
    summary: {
      ar: "فضاء آمن للأسر لتبادل الخبرات وتعلم أساليب الاحتواء النفسي السليم.",
      fr: "Espace sécurisé pour partager des expériences et adopter les bons réflexes.",
      en: "A welcoming space for families to share experiences and learn supportive habits.",
    },
    details: {
      ar: "تُنظم اللقاءات أسبوعياً بإشراف مختصين في الطب النفسي وعلم الاجتماع الأسري لمساعدة الأسر على تجاوز القلق وبناء الثقة.",
      fr: "Rencontres hebdomadaires animées par des spécialistes pour apaiser les tensions familiales.",
      en: "Weekly moderated sessions helping households reduce tension and restore mutual trust.",
    },
    eligibility: {
      ar: "الأولياء والأقارب الداعمون",
      fr: "Parents et proches aidants",
      en: "Parents and supportive relatives",
    },
    contactLine: "031 68 14 70",
  },
  {
    id: "srv-3",
    category: "social",
    title: {
      ar: "التوجيه المهني وإعادة الإدماج",
      fr: "Orientation professionnelle & réinsertion",
      en: "Vocational training & reintegration",
    },
    summary: {
      ar: "مرافقة نحو التكوين المهني وفرص العمل والعودة المستقرة للحياة اليومية.",
      fr: "Accompagnement vers la formation, l'emploi et la stabilité quotidienne.",
      en: "Support connecting recovered youth with training centers and employment.",
    },
    details: {
      ar: "يشمل البرنامج تقييم المهارات الشخصية، إعداد السيرة الذاتية، والتنسيق مع مراكز التكوين المهني والمبادرات المحلية.",
      fr: "Bilan de compétences, préparation de CV et mise en relation avec les centres de formation.",
      en: "Includes skills mapping, CV guidance, and referrals to certified training programs.",
    },
    eligibility: {
      ar: "المستفيدون في مرحلة تثبيت التعافي",
      fr: "Bénéficiaires en phase de consolidation",
      en: "Participants in recovery stabilization phase",
    },
    contactLine: "036 92 55 04",
  },
  {
    id: "srv-4",
    category: "legal",
    title: {
      ar: "الاستشارة القانونية والوقاية",
      fr: "Conseil juridique et prévention",
      en: "Legal rights & prevention info",
    },
    summary: {
      ar: "معلومات مبسطة حول حقوق العلاج الطوعي والسرية المهنية.",
      fr: "Informations claires sur le droit aux soins volontaires et la confidentialité.",
      en: "Plain-language information about voluntary care rights and confidentiality.",
    },
    details: {
      ar: "يوضح الدليل الإطار القانوني الجزائري الذي يحمي الشخص الذي يبادر طوعاً لطلب العلاج والمتابعة الطبية.",
      fr: "Présentation du cadre légal protégeant toute démarche volontaire de soins.",
      en: "Explains the legal framework protecting individuals who voluntarily seek care.",
    },
    eligibility: {
      ar: "متاح للجميع مجاناً",
      fr: "Accessible gratuitement à tous",
      en: "Free and open to everyone",
    },
    contactLine: "021 96 42 10",
  },
];

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: "news-1",
    title: {
      ar: "معاً لنشر الوعي النفسي",
      fr: "Ensemble pour la sensibilisation",
      en: "Together for mental health awareness",
    },
    subtitle: {
      ar: "خطوة نحو مجتمع أكثر وعياً ودعماً",
      fr: "Un pas vers une société plus solidaire",
      en: "A step toward a more supportive community",
    },
    body: {
      ar: "تُطلق منصة Recovery DZ حملة توعوية وطنية تهدف إلى كسر الوصمة الاجتماعية وتشجيع الشباب والأسر على طلب المرافقة النفسية المبكرة في جو من السرية والاحترام.",
      fr: "La plateforme Recovery DZ lance une campagne nationale visant à briser la stigmatisation et encourager l'accès précoce aux soins.",
      en: "Recovery DZ is running a national awareness initiative to reduce stigma and encourage early, confidential psychological support for youth and families.",
    },
    date: { ar: "ديسمبر 2026", fr: "Décembre 2026", en: "December 2026" },
    image: AWARENESS_RIBBON_IMAGE,
  },
  {
    id: "news-2",
    title: {
      ar: "لقاءات أسبوعية لدعم الأسر",
      fr: "Rencontres hebdomadaires des familles",
      en: "Weekly family support circles",
    },
    subtitle: {
      ar: "مساحات حوار هادئة بإشراف مختصين",
      fr: "Des échanges encadrés par des experts",
      en: "Calm moderated sessions with specialists",
    },
    body: {
      ar: "فُتحت أبواب التسجيل للقاءات الإرشاد الأسري في الجزائر ووهران وقسنطينة، مع إمكانية المشاركة الافتراضية للأسر من مختلف الولايات.",
      fr: "Les inscriptions aux ateliers familiaux sont ouvertes à Alger, Oran et Constantine, avec une option à distance.",
      en: "Registration is open for weekly family guidance sessions in Algiers, Oran, and Constantine, with remote participation available.",
    },
    date: { ar: "نوفمبر 2026", fr: "Novembre 2026", en: "November 2026" },
    image: AWARENESS_RIBBON_IMAGE,
  },
  {
    id: "news-3",
    title: {
      ar: "تحديث دليل مراكز المرافقة",
      fr: "Mise à jour de l'annuaire des centres",
      en: "Updated care center directory",
    },
    subtitle: {
      ar: "أرقام وهياكل استقبال جديدة عبر الولايات",
      fr: "Nouvelles adresses et contacts vérifiés",
      en: "Verified contacts across more wilayas",
    },
    body: {
      ar: "تمت إضافة نقاط استقبال جديدة ومراجعة أوقات العمل في عدد من الولايات الجنوبية والداخلية لتسهيل الوصول إلى المرافقة المجانية.",
      fr: "De nouveaux points d'accueil ont été ajoutés dans les wilayas du Sud et de l'intérieur pour faciliter l'accès aux soins.",
      en: "Additional support points and updated schedules have been added across southern and inland wilayas to make care easier to reach.",
    },
    date: { ar: "أكتوبر 2026", fr: "Octobre 2026", en: "October 2026" },
    image: AWARENESS_RIBBON_IMAGE,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: {
      ar: "أحسنت! وصلت إلى 70% من برنامجك الحالي",
      fr: "Bravo ! Vous avez atteint 70 % de votre programme",
      en: "Well done! You reached 70% of your program",
    },
    time: { ar: "منذ ساعتين", fr: "Il y a 2 h", en: "2 hours ago" },
    read: false,
    route: "programs",
  },
  {
    id: "n2",
    title: {
      ar: "تذكير بجلسة الإرشاد الأسري هذا الأسبوع",
      fr: "Rappel : séance familiale cette semaine",
      en: "Reminder: family support circle this week",
    },
    time: { ar: "أمس", fr: "Hier", en: "Yesterday" },
    read: false,
    route: "support",
  },
];

export const FAQ_ITEMS = [
  {
    id: "faq-1",
    q: {
      ar: "هل تبقى بياناتي ومحادثاتي سرية بالكامل؟",
      fr: "Mes données restent-elles strictement confidentielles ?",
      en: "Are my records and messages kept confidential?",
    },
    a: {
      ar: "نعم. تحفظ المنصة تقدمك وتفضيلاتك محلياً في متصفحك، كما تخضع جميع مراكز العلاج المعتمدة لقواعد السر الطبي والخصوصية التامة.",
      fr: "Oui. Votre progression reste locale dans votre navigateur, et tous les centres partenaires respectent le secret médical.",
      en: "Yes. Your progress stays private in your browser, and all partner centers follow strict medical confidentiality rules.",
    },
  },
  {
    id: "faq-2",
    q: {
      ar: "كيف أختار مركز العلاج الأقرب إلى ولايتي؟",
      fr: "Comment choisir le centre le plus proche ?",
      en: "How do I find the closest care center?",
    },
    a: {
      ar: "انتقل إلى قسم مراكز العلاج والمرافقة واستخدم البحث أو اضغط مباشرة على ولايتك في خريطة الجزائر لعرض العنوان وأوقات العمل ورقم الهاتف.",
      fr: "Rendez-vous dans Centres de soins, utilisez la recherche ou cliquez directement sur votre wilaya sur la carte.",
      en: "Open Care Centers, search by name, or click your wilaya on the Algeria map to view address, hours, and phone.",
    },
  },
  {
    id: "faq-3",
    q: {
      ar: "هل الخدمات والمرافقة مجانية؟",
      fr: "Les services d'accompagnement sont-ils gratuits ?",
      en: "Are the care and listening services free?",
    },
    a: {
      ar: "نعم، توفر المراكز الوسيطة العمومية وخطوط الاستماع الوطنية خدمات التقييم والمرافقة النفسية والتوجيه الأسري مجاناً.",
      fr: "Oui, les centres publics intermédiaires et les lignes d'écoute offrent des services gratuits.",
      en: "Yes, public intermediate care centers and national listening lines provide free guidance and psychological support.",
    },
  },
];

export const SVG_STUDIO_TEMPLATES: SvgTemplate[] = [
  {
    id: "tpl-emblem",
    title: {
      ar: "شعار Recovery DZ",
      fr: "Emblème Recovery DZ",
      en: "Recovery DZ Emblem",
    },
    subtitle: {
      ar: "طبقات الشعار والأوراق والنصوص",
      fr: "Calques du logo, feuilles et titres",
      en: "Logo mark, botanical leaves & title layers",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260" width="640" height="260">
  <g id="layer-backdrop" data-layer-name="الخلفية">
    <rect x="0" y="0" width="640" height="260" rx="28" fill="#EEF6F4"/>
    <circle cx="540" cy="40" r="110" fill="#DCEFE5"/>
  </g>
  <g id="layer-leaves" data-layer-name="أوراق النمو">
    <path d="M126 196 C100 144, 62 110, 44 66 C88 78, 120 116, 126 196 Z" fill="#17904B"/>
    <path d="M126 196 C152 144, 190 110, 208 66 C164 78, 132 116, 126 196 Z" fill="#0D6241"/>
    <path d="M126 196 C118 140, 122 98, 126 56 C138 98, 140 140, 126 196 Z" fill="#41B872"/>
  </g>
  <g id="layer-person" data-layer-name="رمز الأمل">
    <circle cx="126" cy="96" r="16" fill="#0B4F35"/>
    <path d="M84 114 C104 134, 148 134, 168 114 C150 156, 102 156, 84 114 Z" fill="#17904B"/>
  </g>
  <g id="layer-title" data-layer-name="العنوان والشعار">
    <text x="248" y="128" font-family="Cairo, sans-serif" font-size="52" font-weight="800" fill="#095234">Recovery DZ</text>
    <text x="248" y="168" font-family="Cairo, sans-serif" font-size="22" font-weight="600" fill="#2A6150">معاً .. نحو تعافي مستدام</text>
  </g>
</svg>`,
  },
  {
    id: "tpl-card",
    title: {
      ar: "بطاقة توعية صحية",
      fr: "Carte de sensibilisation",
      en: "Wellness Awareness Card",
    },
    subtitle: {
      ar: "ملصق قابل للتعديل لوسائل التواصل",
      fr: "Visuel modifiable pour la campagne",
      en: "Editable campaign badge & message",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300" width="640" height="300">
  <g id="layer-bg" data-layer-name="خلفية البطاقة">
    <rect x="0" y="0" width="640" height="300" rx="28" fill="#E6F4E9"/>
    <rect x="20" y="20" width="600" height="260" rx="20" fill="#FFFFFF" stroke="#CBE3D1" stroke-width="2"/>
  </g>
  <g id="layer-band" data-layer-name="الشريط العلوي">
    <rect x="20" y="20" width="600" height="62" rx="20" fill="#0D6241"/>
    <rect x="20" y="54" width="600" height="28" fill="#0D6241"/>
    <text x="320" y="59" text-anchor="middle" font-family="Cairo, sans-serif" font-size="22" font-weight="700" fill="#FFFFFF">معاً لنشر الوعي النفسي</text>
  </g>
  <g id="layer-shield" data-layer-name="أيقونة الحماية">
    <circle cx="122" cy="178" r="54" fill="#E6F4E9"/>
    <path d="M122 134 L156 148 V180 C156 202 140 218 122 226 C104 218 88 202 88 180 V148 Z" fill="#17904B"/>
    <path d="M108 179 L118 189 L138 168" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g id="layer-copy" data-layer-name="النص الرئيسي">
    <text x="210" y="168" font-family="Cairo, sans-serif" font-size="30" font-weight="800" fill="#0C2B3C">خطوة واحدة كل يوم</text>
    <text x="210" y="206" font-family="Cairo, sans-serif" font-size="18" font-weight="500" fill="#4B6472">نحو مجتمع أكثر وعياً ودعماً للشباب والأسر</text>
  </g>
</svg>`,
  },
  {
    id: "tpl-map",
    title: {
      ar: "خريطة تغطية المراكز",
      fr: "Carte de couverture",
      en: "Coverage Map Graphic",
    },
    subtitle: {
      ar: "حدود الجزائر والدبابيس والعنوان",
      fr: "Contours, repères et légende",
      en: "Algeria outline, pins & label layers",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300" width="640" height="300">
  <g id="layer-surface" data-layer-name="سطح الخريطة">
    <rect x="0" y="0" width="640" height="300" rx="28" fill="#F2F8F8"/>
  </g>
  <g id="layer-algeria" data-layer-name="حدود الجزائر">
    <path d="M105 72 L152 62 L212 58 L254 64 L268 112 L254 150 L264 202 L226 244 L172 238 L108 188 L88 148 L96 106 Z" fill="#D9EFE1" stroke="#17904B" stroke-width="3"/>
  </g>
  <g id="layer-pins" data-layer-name="مواقع المراكز">
    <circle cx="176" cy="78" r="9" fill="#0D6241"/>
    <circle cx="122" cy="96" r="9" fill="#17904B"/>
    <circle cx="222" cy="84" r="9" fill="#17904B"/>
    <circle cx="204" cy="148" r="9" fill="#0D6241"/>
    <circle cx="172" cy="202" r="9" fill="#17904B"/>
  </g>
  <g id="layer-label" data-layer-name="عنوان التغطية">
    <text x="320" y="138" font-family="Cairo, sans-serif" font-size="30" font-weight="800" fill="#095234">شبكة المراكز الوطنية</text>
    <text x="320" y="176" font-family="Cairo, sans-serif" font-size="18" font-weight="500" fill="#4B6472">مرافقة نفسية واجتماعية عبر الولايات</text>
  </g>
</svg>`,
  },
];
