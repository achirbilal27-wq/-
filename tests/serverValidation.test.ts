import assert from "node:assert/strict";
import test from "node:test";
import {
  canTransitionAppointment,
  isValidAdminCollection,
  isValidAdminContent,
  parseCmsRevision,
  validateAppointmentInput,
} from "../src/lib/serverValidation";

const localized = { ar: "نص", fr: "Texte", en: "Text" };

test("appointment request requires consent and bounded contact fields", () => {
  const valid = {
    centerId: "algiers-frantz",
    centerName: "مركز باب الواد",
    contactAlias: "مستخدم",
    contactPhone: "+213 555 123 456",
    consentDataProcessing: true,
  };
  assert.deepEqual(validateAppointmentInput(valid), valid);
  assert.equal(validateAppointmentInput({ ...valid, consentDataProcessing: false }), null);
  assert.equal(validateAppointmentInput({ ...valid, contactPhone: "call me" }), null);
  assert.equal(validateAppointmentInput({ ...valid, centerId: "../other" }), null);
});

test("specialist appointment transitions are constrained", () => {
  assert.equal(canTransitionAppointment("requested", "accepted", "specialist"), true);
  assert.equal(canTransitionAppointment("requested", "declined", "specialist"), true);
  assert.equal(canTransitionAppointment("accepted", "completed", "specialist"), true);
  assert.equal(canTransitionAppointment("requested", "completed", "specialist"), false);
  assert.equal(canTransitionAppointment("completed", "cancelled", "owner"), false);
});

test("CMS FAQ collection enforces localized fields and unique IDs", () => {
  const valid = [{ id: "faq-1", q: localized, a: localized }];
  assert.equal(isValidAdminCollection("faqs", valid), true);
  assert.equal(isValidAdminCollection("faqs", [{ ...valid[0], id: "" }]), false);
  assert.equal(isValidAdminCollection("faqs", [valid[0], valid[0]]), false);
  assert.equal(isValidAdminCollection("faqs", [{ id: "faq-2", q: { ar: "x" }, a: localized }]), false);
});

test("CMS document requires all five valid collections and rejects unknown keys", () => {
  const content = {
    programs: [{ id: "program-1", title: localized, subtitle: localized, description: localized,
      cardBg: "#fff", btnBg: "#000", btnHover: "#111", iconColor: "#222",
      accentText: "#333", borderColor: "#444",
      modules: [{ id: "module-1", title: localized, description: localized,
        durationMinutes: 5, category: "reading" }] }],
    centers: [{ id: "center-1", name: localized, wilaya: localized, address: localized, hours: localized,
      wilayaCode: "16", phone: "100", type: "public", specialties: [localized], mapX: 20, mapY: 30 }],
    services: [{ id: "service-1", category: "social", title: localized, summary: localized,
      details: localized, eligibility: localized, contactLine: "100" }],
    news: [{ id: "news-1", title: localized, subtitle: localized, body: localized, date: localized }],
    faqs: [{ id: "faq-1", q: localized, a: localized }],
  };
  assert.equal(isValidAdminContent(content), true);
  const realPlatformCoordinates = {
    ...content,
    centers: [{ ...content.centers[0], mapX: 158, mapY: 162 }],
    news: [{ id: "news-2", title: localized, subtitle: localized, body: localized, date: localized,
      image: "/assets/awareness-ribbon.jpg" }],
  };
  assert.equal(isValidAdminContent(realPlatformCoordinates), true);
  assert.equal(isValidAdminContent({ ...content, extra: [] }), false);
});

test("appointment phone validation requires 7 to 15 actual digits", () => {
  const base = {
    centerId: "algiers-frantz",
    centerName: "مركز باب الواد",
    contactAlias: "مستخدم",
    consentDataProcessing: true,
  };
  assert.ok(validateAppointmentInput({ ...base, contactPhone: "+213 555 123 456" }));
  assert.equal(validateAppointmentInput({ ...base, contactPhone: "+++++++" }), null);
  assert.equal(validateAppointmentInput({ ...base, contactPhone: "123456" }), null);
  assert.equal(validateAppointmentInput({ ...base, contactPhone: "1234567890123456" }), null);
});

test("CMS revisions reject malformed, fractional, negative, and unsafe values", () => {
  assert.equal(parseCmsRevision(undefined), 0);
  assert.equal(parseCmsRevision(0), 0);
  assert.equal(parseCmsRevision(12), 12);
  assert.equal(parseCmsRevision("12"), null);
  assert.equal(parseCmsRevision(-1), null);
  assert.equal(parseCmsRevision(1.5), null);
  assert.equal(parseCmsRevision(Number.MAX_SAFE_INTEGER + 1), null);
});

test("CMS program module identifiers must be unique", () => {
  const module = { id: "module-1", title: localized, description: localized,
    durationMinutes: 5, category: "reading" };
  const program = [{ id: "program-1", title: localized, subtitle: localized, description: localized,
    cardBg: "#fff", btnBg: "#000", btnHover: "#111", iconColor: "#222",
    accentText: "#333", borderColor: "#444", modules: [module, { ...module }] }];
  assert.equal(isValidAdminCollection("programs", program), false);
});
