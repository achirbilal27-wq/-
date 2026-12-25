import React from "react";
import type { GalleryItem, Language, ManagedPage, PlatformEvent } from "../types";

function localized(value: { ar: string; fr: string; en: string }, language: Language) {
  return value[language] || value.ar;
}

function EmptyState({ language, title }: { language: Language; title: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#cbdcda] bg-white/80 p-8 text-center">
      <p className="font-bold text-[#355260]">{title}</p>
      <p className="mt-2 text-sm text-[#78909a]">
        {language === "ar" ? "سيظهر المحتوى هنا عند إضافته من لوحة التحكم." : language === "fr" ? "Le contenu apparaîtra ici après son ajout dans le tableau de bord." : "Content will appear here after it is added in the admin dashboard."}
      </p>
    </div>
  );
}

export function ManagedAboutView({ pages, language }: { pages: ManagedPage[]; language: Language }) {
  const activePages = pages.filter((page) => page.title[language]?.trim() || page.title.ar.trim());
  if (!activePages.length) return <EmptyState language={language} title={language === "ar" ? "لا توجد صفحات تعريفية منشورة." : "No published information pages yet."} />;
  return (
    <div className="space-y-5 animate-gentle-in">
      {activePages.map((page) => (
        <article key={page.id} className="surface-card overflow-hidden rounded-[22px] border border-[#dce8e7]">
          {page.image && <img src={page.image} alt={localized(page.title, language)} className="h-56 w-full object-cover" loading="lazy" />}
          <div className="space-y-4 p-5 sm:p-7">
            <h1 className="text-2xl font-extrabold text-[#0c2b3c]">{localized(page.title, language)}</h1>
            <p className="text-lg font-bold leading-relaxed text-[#0d6241]">{localized(page.intro, language)}</p>
            <p className="whitespace-pre-line text-sm leading-8 text-[#4b6472]">{localized(page.body, language)}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export function ManagedEventsView({ events, language }: { events: PlatformEvent[]; language: Language }) {
  const sorted = [...events].sort((a, b) => a.date.ar.localeCompare(b.date.ar));
  if (!sorted.length) return <EmptyState language={language} title={language === "ar" ? "لا توجد فعاليات منشورة حالياً." : language === "fr" ? "Aucun événement publié pour le moment." : "No events have been published yet."} />;
  return (
    <div className="space-y-4 animate-gentle-in">
      <h1 className="text-2xl font-extrabold text-[#0c2b3c]">{language === "ar" ? "الفعاليات والأنشطة" : language === "fr" ? "Événements et activités" : "Events and activities"}</h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {sorted.map((event) => (
          <article key={event.id} className="surface-card overflow-hidden rounded-[20px] border border-[#dce8e7]">
            {event.image && <img src={event.image} alt={localized(event.title, language)} className="h-44 w-full object-cover" loading="lazy" />}
            <div className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#e6f4ec] px-3 py-1 text-xs font-bold text-[#0d6241]">{localized(event.date, language)}</span>
                <span className="text-xs font-bold text-[#78909a]">{event.status === "upcoming" ? (language === "ar" ? "قادمة" : language === "fr" ? "À venir" : "Upcoming") : (language === "ar" ? "سابقة" : language === "fr" ? "Passé" : "Past")}</span>
              </div>
              <h2 className="text-lg font-extrabold text-[#0c2b3c]">{localized(event.title, language)}</h2>
              <p className="text-sm font-semibold leading-relaxed text-[#0d6241]">{localized(event.summary, language)}</p>
              <p className="whitespace-pre-line text-sm leading-7 text-[#4b6472]">{localized(event.details, language)}</p>
              <p className="border-t border-[#e5eeee] pt-3 text-xs font-bold text-[#607782]">{localized(event.location, language)}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ManagedGalleryView({ items, language }: { items: GalleryItem[]; language: Language }) {
  if (!items.length) return <EmptyState language={language} title={language === "ar" ? "المعرض فارغ حالياً." : language === "fr" ? "La galerie est actuellement vide." : "The gallery is currently empty."} />;
  return (
    <div className="space-y-4 animate-gentle-in">
      <h1 className="text-2xl font-extrabold text-[#0c2b3c]">{language === "ar" ? "معرض الصور" : language === "fr" ? "Galerie" : "Gallery"}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <figure key={item.id} className="surface-card overflow-hidden rounded-[18px] border border-[#dce8e7]">
            <img src={item.image} alt={localized(item.title, language)} className="aspect-[4/3] w-full object-cover" loading="lazy" />
            <figcaption className="space-y-1.5 p-4">
              <p className="font-extrabold text-[#0c2b3c]">{localized(item.title, language)}</p>
              <p className="text-sm leading-relaxed text-[#607782]">{localized(item.caption, language)}</p>
              <p className="text-xs font-bold text-[#0d6241]">{localized(item.category, language)}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
