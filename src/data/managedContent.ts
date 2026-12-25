import type { GalleryItem, ManagedPage, PlatformEvent, PlatformSurvey } from "../types";

export const INITIAL_MANAGED_PAGES: ManagedPage[] = [
  {
    id: "about-platform",
    title: {
      ar: "عن منصة Recovery DZ",
      fr: "À propos de Recovery DZ",
      en: "About Recovery DZ",
    },
    intro: {
      ar: "منصة رقمية للمرافقة النفسية والاجتماعية ودعم مسارات التعافي.",
      fr: "Une plateforme numérique d’accompagnement psychologique et social des parcours de rétablissement.",
      en: "A digital platform for psychological and social support throughout recovery journeys.",
    },
    body: {
      ar: "تجمع المنصة بين البرامج الإرشادية، ودليل مراكز العلاج والمرافقة، والخدمات المتاحة، ومصادر المساعدة. وتهدف إلى تسهيل الوصول إلى المعلومات والدعم مع احترام خصوصية المستخدمين.",
      fr: "La plateforme rassemble des programmes d’accompagnement, un annuaire des centres, des services et des ressources d’aide. Elle vise à faciliter l’accès à l’information et au soutien tout en respectant la confidentialité des utilisateurs.",
      en: "The platform brings together guidance programs, a directory of care and support centers, available services, and help resources. It aims to make information and support easier to access while respecting users’ privacy.",
    },
  },
];

export const INITIAL_PLATFORM_EVENTS: PlatformEvent[] = [];
export const INITIAL_GALLERY_ITEMS: GalleryItem[] = [];

export const INITIAL_PLATFORM_SURVEYS: PlatformSurvey[] = [];
