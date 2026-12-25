import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { GoogleGenAI } from "@google/genai";
import {
  canTransitionAppointment,
  isValidAdminContent,
  parseCmsRevision,
  validateAppointmentInput,
} from "./src/lib/serverValidation";

const PORT = Number(process.env.PORT || 8080);
// These are public Firebase web configuration values from App-of-rokaya.
// The Gemini key remains server-only and is never exposed to the browser.
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY ||
  "AIzaSyCw2IwWtxjsz9H_ORJmmjJViM5cPvFQCu8";
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID ||
  "gen-lang-client-0599184832";
const FIREBASE_DATABASE_ID =
  process.env.FIREBASE_DATABASE_ID ||
  process.env.VITE_FIREBASE_DATABASE_ID ||
  "ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64";
const PRIMARY_ADMIN_EMAIL = "achirbilal10@gmail.com";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const HAS_GEMINI_KEY = Boolean(GEMINI_API_KEY) &&
  !GEMINI_API_KEY.startsWith("YOUR_") &&
  !GEMINI_API_KEY.startsWith("MY_");
const IDENTITY_BASE = "https://identitytoolkit.googleapis.com/v1";
const FIRESTORE_BASE = () =>
  "https://firestore.googleapis.com/v1/projects/" +
  encodeURIComponent(FIREBASE_PROJECT_ID) +
  "/databases/" +
  encodeURIComponent(FIREBASE_DATABASE_ID) +
  "/documents";

type UserRole = "recovering" | "family" | "specialist" | "admin";
interface FirebaseUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}
interface FirestoreDocument {
  name?: string;
  updateTime?: string;
  fields?: Record<string, Record<string, unknown>>;
}
interface RequestWithAuth extends Request {
  firebaseUser?: FirebaseUser;
  firebaseIdToken?: string;
  firebaseRole?: UserRole;
}
interface IdentityLookup {
  users?: Array<{
    localId?: string;
    email?: string;
    displayName?: string;
    emailVerified?: boolean;
    disabled?: boolean;
  }>;
  error?: { message?: string };
}

declare global {
  namespace Express {
    interface Request {
      firebaseUser?: FirebaseUser;
      firebaseIdToken?: string;
      firebaseRole?: UserRole;
    }
  }
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function safeString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= max ? text : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPublishedCentre(content: unknown, centerId: string, suppliedName: string): boolean {
  if (!isRecord(content) || !Array.isArray(content.centers)) return false;
  const centre = content.centers.find((item) => isRecord(item) && item.id === centerId);
  if (!isRecord(centre) || !isRecord(centre.name)) return false;
  const localizedName = centre.name;
  return ["ar", "fr", "en"].some((language) => {
    const candidate = localizedName[language];
    return typeof candidate === "string" && candidate === suppliedName;
  });
}

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token && token.length < 8192 ? token : null;
}

async function verifyFirebaseToken(token: string): Promise<FirebaseUser> {
  if (!FIREBASE_API_KEY) throw new ApiError(503, "Firebase API configuration is missing.");
  const response = await fetch(
    IDENTITY_BASE + "/accounts:lookup?key=" + encodeURIComponent(FIREBASE_API_KEY),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }
  );
  const payload = (await response.json().catch(() => ({}))) as IdentityLookup;
  const user = payload.users?.[0];
  if (!response.ok || !user?.localId || user.disabled) {
    throw new ApiError(401, "Authentication token is invalid or expired.");
  }
  if (user.emailVerified !== true) {
    throw new ApiError(403, "A verified email address is required.");
  }
  return {
    uid: user.localId,
    email: String(user.email || "").slice(0, 160),
    displayName: String(user.displayName || "").slice(0, 80),
    emailVerified: true,
  };
}

function firestoreUrl(path: string): string {
  if (!FIREBASE_PROJECT_ID) throw new ApiError(503, "Firebase project configuration is missing.");
  return FIRESTORE_BASE() + "/" + path;
}
function firestoreActionUrl(action: "commit" | "runQuery"): string {
  if (!FIREBASE_PROJECT_ID) throw new ApiError(503, "Firebase project configuration is missing.");
  return FIRESTORE_BASE() + ":" + action;
}

async function firestoreGet(token: string, path: string): Promise<FirestoreDocument | null> {
  const response = await fetch(firestoreUrl(path), {
    headers: { Authorization: "Bearer " + token },
  });
  if (response.status === 404) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = (payload as { error?: { status?: string } }).error?.status || "FIRESTORE_ERROR";
    throw new ApiError(response.status === 403 ? 403 : 502, "Firestore read failed: " + code);
  }
  return payload as FirestoreDocument;
}

async function firestoreCommit(
  token: string,
  writes: Record<string, unknown>[]
): Promise<void> {
  if (!writes.length) return;
  const response = await fetch(firestoreActionUrl("commit"), {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ writes }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = (payload as { error?: { status?: string } }).error?.status || "FIRESTORE_WRITE_FAILED";
    const status = response.status === 403 ? 403
      : code === "FAILED_PRECONDITION" || code === "ALREADY_EXISTS" ? 409
      : 502;
    throw new ApiError(status, status === 409 ? "The record changed in another session. Reload before saving again." : "Firestore write failed: " + code);
  }
}

async function firestoreQueryAll(
  token: string,
  collectionId: string,
  pageSize = 100
): Promise<FirestoreDocument[]> {
  const response = await fetch(firestoreActionUrl("runQuery"), {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        limit: pageSize,
      },
    }),
  });
  const payload = (await response.json().catch(() => [])) as Array<{ document?: FirestoreDocument }>;
  if (!response.ok) {
    throw new ApiError(response.status === 403 ? 403 : 502, "Firestore query failed.");
  }
  return Array.isArray(payload)
    ? newestFirst(payload.flatMap((row) => row.document ? [row.document] : []))
    : [];
}

async function firestoreQuery(
  token: string,
  collectionId: string,
  field: string,
  uid: string,
  pageSize = 50
): Promise<FirestoreDocument[]> {
  const response = await fetch(firestoreActionUrl("runQuery"), {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: field },
            op: "EQUAL",
            value: { stringValue: uid },
          },
        },
        limit: pageSize,
      },
    }),
  });
  const payload = (await response.json().catch(() => [])) as Array<{ document?: FirestoreDocument }>;
  if (!response.ok) {
    throw new ApiError(response.status === 403 ? 403 : 502, "Firestore query failed.");
  }
  return Array.isArray(payload)
    ? payload.flatMap((row) => row.document ? [row.document] : [])
    : [];
}

function newestFirst(documents: FirestoreDocument[]): FirestoreDocument[] {
  return documents.sort((left, right) => {
    const leftTime = Date.parse(String(decodeValue(left.fields?.createdAt) || ""));
    const rightTime = Date.parse(String(decodeValue(right.fields?.createdAt) || ""));
    return (Number.isFinite(rightTime) ? rightTime : 0) -
      (Number.isFinite(leftTime) ? leftTime : 0);
  });
}

function decodeValue(value: Record<string, unknown> | undefined): unknown {
  if (!value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) {
    const items = (value.arrayValue as { values?: Array<Record<string, unknown>> } | undefined)?.values || [];
    return items.map(decodeValue);
  }
  if ("mapValue" in value) {
    const fields = (value.mapValue as { fields?: Record<string, Record<string, unknown>> } | undefined)?.fields || {};
    return decodeFields(fields);
  }
  return null;
}

function decodeFields(fields: Record<string, Record<string, unknown>> | undefined): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields || {}).map(([key, value]) => [key, decodeValue(value)]));
}

function stringField(value: string): Record<string, string> {
  return { stringValue: value };
}
function stringArrayField(values: string[]): Record<string, unknown> {
  return { arrayValue: { values: values.map((value) => ({ stringValue: value })) } };
}
function integerField(value: number): Record<string, string> {
  return { integerValue: String(value) };
}
function booleanField(value: boolean): Record<string, boolean> {
  return { booleanValue: value };
}
function documentName(path: string): string {
  return "projects/" + FIREBASE_PROJECT_ID +
    "/databases/" + FIREBASE_DATABASE_ID +
    "/documents/" + path;
}
function serverTimestamp(fieldPath: string): Record<string, unknown> {
  return { fieldPath, setToServerValue: "REQUEST_TIME" };
}
function resourceId(): string {
  return randomUUID().replace(/-/g, "");
}

async function getRole(token: string, uid: string, email = ""): Promise<UserRole> {
  if (email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL) return "admin";
  const [admin, cmsRole, profile, recoverySpecialistRole] = await Promise.all([
    firestoreGet(token, "admins/" + encodeURIComponent(uid)),
    firestoreGet(token, "cmsRoles/" + encodeURIComponent(uid)),
    firestoreGet(token, "users/" + encodeURIComponent(uid)),
    firestoreGet(token, "recoverySpecialistRoles/" + encodeURIComponent(uid)),
  ]);
  const roleFields = decodeFields(cmsRole?.fields);
  if (admin || roleFields.role === "admin") return "admin";
  const profileFields = decodeFields(profile?.fields);
  if (profileFields.role === "specialist" &&
      profileFields.accountStatus !== "suspended" &&
      recoverySpecialistRole) return "specialist";
  if (profileFields.role === "family") return "family";
  return "recovering";
}

async function requireAdmin(req: RequestWithAuth): Promise<void> {
  const user = req.firebaseUser;
  const token = req.firebaseIdToken;
  if (!user || !token) throw new ApiError(401, "Sign-in is required.");
  const role = await getRole(token, user.uid, user.email);
  req.firebaseRole = role;
  if (role !== "admin") throw new ApiError(403, "Administrator permission is required.");
}

async function requireSpecialist(req: RequestWithAuth): Promise<void> {
  const user = req.firebaseUser;
  const token = req.firebaseIdToken;
  if (!user || !token) throw new ApiError(401, "Sign-in is required.");
  const role = await getRole(token, user.uid, user.email);
  req.firebaseRole = role;
  if (role !== "specialist" && role !== "admin") {
    throw new ApiError(403, "Verified specialist permission is required.");
  }
}

function parseCmsPayload(document: FirestoreDocument | null): { content: unknown; revision: number } {
  const fields = decodeFields(document?.fields);
  const raw = fields.payloadJson;
  if (typeof raw !== "string" || raw.length > 950000) return { content: null, revision: 0 };
  let content: unknown;
  try {
    content = JSON.parse(raw);
  } catch {
    throw new ApiError(502, "Stored CMS content is invalid JSON.");
  }
  const revision = parseCmsRevision(fields.revision);
  if (revision === null) throw new ApiError(502, "Stored CMS revision is invalid.");
  return { content, revision };
}

function appointmentResponse(document: FirestoreDocument): Record<string, unknown> {
  const fields = decodeFields(document.fields);
  const name = String(document.name || "");
  const id = name.split("/").pop() || "";
  return { id, ...fields };
}

const distillPrompt = [
  "You are the Recovery DZ educational information guide.",
  "Use respectful, clear Arabic, French, or English matching the requested language.",
  "You are not a doctor or therapist. Never diagnose, prescribe, or provide medical treatment instructions.",
  "Do not provide instructions for obtaining, using, concealing, or stopping substances.",
  "Do not request private journal entries, medical records, full legal names, or unnecessary identifiers.",
  "For clinical questions, explain the platform cannot assess the situation and recommend speaking with a qualified human professional.",
  "Keep answers brief, practical, non-judgmental, and limited to platform navigation and general educational information.",
].join("\n");

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb", strict: true }));
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGINS || "https://achirbilal27-wq.github.io,http://localhost:3000,http://localhost:5173")
      .split(",").map((origin) => origin.trim()).filter(Boolean)
  );
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.has(origin)) {
      res.status(403).json({ error: "Origin is not allowed." });
      return;
    }
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  app.use("/api", (req, res, next) => {
    if (req.method === "GET" || req.path === "/health") {
      next();
      return;
    }
    const token = bearerToken(req);
    const tokenFingerprint = token
      ? createHash("sha256").update(token).digest("hex").slice(0, 16)
      : "anonymous";
    const key = (req.ip || req.socket.remoteAddress || "unknown") + ":" + tokenFingerprint;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (rateBuckets.size > 10000) {
      for (const [entryKey, entry] of rateBuckets) {
        if (entry.resetAt <= now) rateBuckets.delete(entryKey);
      }
    }
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    bucket.count += 1;
    if (bucket.count > 30) {
      res.status(429).json({ error: "Too many requests. Try again later." });
      return;
    }
    next();
  });

  const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = bearerToken(req);
      if (!token) throw new ApiError(401, "Authorization Bearer token is required.");
      const user = await verifyFirebaseToken(token);
      const authReq = req as RequestWithAuth;
      authReq.firebaseUser = user;
      authReq.firebaseIdToken = token;
      next();
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Authentication failed." });
    }
  };

  const adminOnly = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await requireAdmin(req as RequestWithAuth);
      next();
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Administrator permission required." });
    }
  };

  const specialistOnly = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await requireSpecialist(req as RequestWithAuth);
      next();
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Specialist permission required." });
    }
  };

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "recovery-dz-api", timestamp: new Date().toISOString() });
  });

  app.get("/api/me", authenticate, async (req: Request, res: Response) => {
    try {
      const authReq = req as RequestWithAuth;
      const user = authReq.firebaseUser!;
      const role = await getRole(authReq.firebaseIdToken!, user.uid, user.email);
      res.json({ uid: user.uid, email: user.email, displayName: user.displayName, role });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load account role." });
    }
  });

  app.get("/api/cms/published", authenticate, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const document = await firestoreGet(authReq.firebaseIdToken!, "recoveryCmsState/published");
      res.json(parseCmsPayload(document));
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load published content." });
    }
  });

  app.get("/api/admin/cms/draft", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const document = await firestoreGet(authReq.firebaseIdToken!, "recoveryCmsState/draft");
      res.json(parseCmsPayload(document));
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load CMS draft." });
    }
  });

  app.put("/api/admin/cms/draft", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const content = req.body?.content;
      if (!isValidAdminContent(content)) throw new ApiError(400, "CMS content failed server-side validation.");
      const payloadJson = JSON.stringify(content);
      if (payloadJson.length > 950000) throw new ApiError(413, "CMS content is too large.");
      const current = await firestoreGet(authReq.firebaseIdToken!, "recoveryCmsState/draft");
      const currentRevision = parseCmsPayload(current).revision;
      const expectedRevision = req.body?.expectedRevision ?? 0;
      if (typeof expectedRevision !== "number" || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
        throw new ApiError(400, "Draft revision is invalid.");
      }
      if (currentRevision !== expectedRevision) {
        throw new ApiError(409, "The CMS draft changed in another session. Reload it before saving.");
      }
      const revision = currentRevision + 1;
      await firestoreCommit(authReq.firebaseIdToken!, [{
        update: {
          name: documentName("recoveryCmsState/draft"),
          fields: {
            stateKey: stringField("draft"),
            schemaVersion: integerField(1),
            revision: integerField(revision),
            payloadJson: stringField(payloadJson),
            centerIds: stringArrayField(content.centers.map((center) => center.id)),
            updatedBy: stringField(authReq.firebaseUser!.uid),
          },
        },
        updateTransforms: [serverTimestamp("updatedAt")],
        currentDocument: current?.updateTime
          ? { updateTime: current.updateTime }
          : { exists: false },
      }]);
      res.json({ saved: true, revision });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not save CMS draft." });
    }
  });

  app.post("/api/admin/cms/publish", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const draft = await firestoreGet(authReq.firebaseIdToken!, "recoveryCmsState/draft");
      const parsed = parseCmsPayload(draft);
      if (!isValidAdminContent(parsed.content)) throw new ApiError(409, "There is no valid CMS draft to publish.");
      const payloadJson = JSON.stringify(parsed.content);
      const auditId = resourceId();
      await firestoreCommit(authReq.firebaseIdToken!, [
        {
          update: {
            name: documentName("recoveryCmsState/published"),
            fields: {
              stateKey: stringField("published"),
              schemaVersion: integerField(1),
              revision: integerField(parsed.revision),
              payloadJson: stringField(payloadJson),
              centerIds: stringArrayField(parsed.content.centers.map((center) => center.id)),
              updatedBy: stringField(authReq.firebaseUser!.uid),
            },
          },
          updateTransforms: [serverTimestamp("updatedAt")],
        },
        {
          update: {
            name: documentName("recoveryCmsAuditLogs/" + auditId),
            fields: {
              actorUid: stringField(authReq.firebaseUser!.uid),
              action: stringField("publish_cms"),
              targetType: stringField("cmsState"),
              targetId: stringField("published"),
            },
          },
          updateTransforms: [serverTimestamp("createdAt")],
        },
      ]);
      res.json({ published: true, revision: parsed.revision });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not publish CMS content." });
    }
  });

  app.put("/api/admin/specialists/:uid", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const uid = safeString(req.params.uid, 128);
      if (!uid || !/^[a-zA-Z0-9_-]+$/.test(uid) || uid === authReq.firebaseUser!.uid) {
        throw new ApiError(400, "A valid different user UID is required.");
      }
      const targetProfile = await firestoreGet(authReq.firebaseIdToken!, "users/" + encodeURIComponent(uid));
      if (!targetProfile) throw new ApiError(404, "A verified Firebase account profile was not found for this UID.");
      const targetProfileData = decodeFields(targetProfile.fields);
      if (targetProfileData.accountStatus === "suspended") {
        throw new ApiError(409, "Suspended accounts cannot receive a specialist role.");
      }
      const currentRole = String(targetProfileData.role || "");
      if (currentRole === "admin") throw new ApiError(409, "An administrator account cannot be converted to a specialist.");
      if (!["recovering", "family", "specialist"].includes(currentRole)) {
        throw new ApiError(409, "Only an existing recovering, family, or verified specialist account can be assigned.");
      }
      const assignmentPath = "recoverySpecialistRoles/" + encodeURIComponent(uid);
      const existingAssignment = await firestoreGet(authReq.firebaseIdToken!, assignmentPath);
      if (existingAssignment) throw new ApiError(409, "A Recovery DZ specialist assignment already exists.");

      if (currentRole === "specialist") {
        const specialistProfile = await firestoreGet(authReq.firebaseIdToken!, "specialists/spec_" + encodeURIComponent(uid));
        const specialistData = decodeFields(specialistProfile?.fields);
        if (!specialistProfile || specialistData.uid !== uid || specialistData.verifiedStatus !== "verified") {
          throw new ApiError(409, "This account has no verified specialist profile in App-of-rokaya.");
        }
      }

      const profileFields = { ...(targetProfile.fields || {}) };
      if (currentRole !== "specialist") {
        delete profileFields.updatedAt;
        profileFields.role = stringField("specialist");
      }
      const writes: Record<string, unknown>[] = [];
      if (currentRole !== "specialist") {
        writes.push({
          update: {
            name: documentName("users/" + encodeURIComponent(uid)),
            fields: profileFields,
          },
          updateTransforms: [serverTimestamp("updatedAt")],
        });
      }
      writes.push({
        update: {
          name: documentName(assignmentPath),
          fields: {
            uid: stringField(uid),
            previousRole: stringField(currentRole),
            assignedBy: stringField(authReq.firebaseUser!.uid),
          },
        },
        updateTransforms: [serverTimestamp("createdAt"), serverTimestamp("updatedAt")],
        currentDocument: { exists: false },
      });
      await firestoreCommit(authReq.firebaseIdToken!, writes);
      res.json({ assigned: true, uid, role: "specialist" });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not assign specialist role." });
    }
  });

  app.delete("/api/admin/specialists/:uid", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const uid = safeString(req.params.uid, 128);
      if (!uid || !/^[a-zA-Z0-9_-]+$/.test(uid) || uid === authReq.firebaseUser!.uid) {
        throw new ApiError(400, "A valid different user UID is required.");
      }
      const assignmentPath = "recoverySpecialistRoles/" + encodeURIComponent(uid);
      const assignment = await firestoreGet(authReq.firebaseIdToken!, assignmentPath);
      if (!assignment) throw new ApiError(404, "Recovery DZ specialist assignment was not found.");
      const assignmentFields = decodeFields(assignment.fields);
      const previousRole = assignmentFields.previousRole === "family" ? "family" : "recovering";
      const profile = await firestoreGet(authReq.firebaseIdToken!, "users/" + encodeURIComponent(uid));
      if (!profile) throw new ApiError(404, "Specialist account profile was not found.");
      const profileFields = { ...(profile.fields || {}) };
      delete profileFields.updatedAt;
      profileFields.role = stringField(previousRole);
      await firestoreCommit(authReq.firebaseIdToken!, [
        {
          update: {
            name: documentName("users/" + encodeURIComponent(uid)),
            fields: profileFields,
          },
          updateTransforms: [serverTimestamp("updatedAt")],
        },
        { delete: documentName(assignmentPath) },
      ]);
      res.json({ removed: true, uid, restoredRole: previousRole });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not remove specialist role." });
    }
  });

  app.post("/api/appointments", authenticate, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const role = await getRole(authReq.firebaseIdToken!, authReq.firebaseUser!.uid, authReq.firebaseUser!.email);
      const profile = await firestoreGet(
        authReq.firebaseIdToken!,
        "users/" + encodeURIComponent(authReq.firebaseUser!.uid)
      );
      const profileRole = decodeFields(profile?.fields).role;
      if ((role !== "recovering" && role !== "family") ||
          (profileRole !== "recovering" && profileRole !== "family")) {
        throw new ApiError(403, "Only an account holder or family account can submit a visit request.");
      }
      const input = validateAppointmentInput(req.body);
      if (!input) throw new ApiError(400, "Appointment request is invalid or consent was not granted.");
      const publishedCms = parseCmsPayload(
        await firestoreGet(authReq.firebaseIdToken!, "recoveryCmsState/published")
      );
      if (!isPublishedCentre(publishedCms.content, input.centerId, input.centerName)) {
        throw new ApiError(409, "The selected centre is not in the currently published platform directory.");
      }
      const id = resourceId();
      const fields = {
        createdByUid: stringField(authReq.firebaseUser!.uid),
        centerId: stringField(input.centerId),
        centerName: stringField(input.centerName),
        contactAlias: stringField(input.contactAlias),
        contactPhone: stringField(input.contactPhone),
        consentDataProcessing: booleanField(true),
        status: stringField("requested"),
      };
      await firestoreCommit(authReq.firebaseIdToken!, [{
        update: { name: documentName("recoveryAppointments/" + id), fields },
        updateTransforms: [serverTimestamp("createdAt"), serverTimestamp("updatedAt")],
        currentDocument: { exists: false },
      }]);
      res.status(201).json({ id, status: "requested" });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not create appointment request." });
    }
  });

  app.get("/api/admin/appointments", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const docs = await firestoreQueryAll(authReq.firebaseIdToken!, "recoveryAppointments", 100);
      res.json({ appointments: docs.map(appointmentResponse) });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load appointment requests." });
    }
  });

  app.get("/api/appointments/mine", authenticate, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const docs = await firestoreQuery(authReq.firebaseIdToken!, "recoveryAppointments", "createdByUid", authReq.firebaseUser!.uid);
      res.json({ appointments: docs.map(appointmentResponse) });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load appointment requests." });
    }
  });

  app.get("/api/specialist/appointments", authenticate, specialistOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const docs = await firestoreQuery(authReq.firebaseIdToken!, "recoveryAppointments", "assignedSpecialistUid", authReq.firebaseUser!.uid);
      res.json({ appointments: docs.map(appointmentResponse) });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not load assigned requests." });
    }
  });

  app.patch("/api/specialist/appointments/:id", authenticate, specialistOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const id = safeString(req.params.id, 100);
      const nextStatusValue = safeString(req.body?.status, 20);
      if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) ||
          !nextStatusValue || !["accepted", "declined", "completed"].includes(nextStatusValue)) {
        throw new ApiError(400, "Appointment ID or status is invalid.");
      }
      const nextStatus = nextStatusValue as "accepted" | "declined" | "completed";
      const path = "recoveryAppointments/" + id;
      const existing = await firestoreGet(authReq.firebaseIdToken!, path);
      if (!existing) throw new ApiError(404, "Appointment not found.");
      const fields = decodeFields(existing.fields);
      if (fields.assignedSpecialistUid !== authReq.firebaseUser!.uid) {
        throw new ApiError(403, "This request is not assigned to your account.");
      }
      if (!canTransitionAppointment(
        fields.status as "requested" | "accepted" | "declined" | "completed" | "cancelled",
        nextStatus,
        "specialist"
      )) throw new ApiError(409, "This appointment status transition is not allowed.");
      const existingFields = { ...(existing.fields || {}) };
      delete existingFields.updatedAt;
      await firestoreCommit(authReq.firebaseIdToken!, [{
        update: {
          name: documentName(path),
          fields: { ...existingFields, status: stringField(nextStatus) },
        },
        updateTransforms: [serverTimestamp("updatedAt")],
        currentDocument: existing.updateTime ? { updateTime: existing.updateTime } : { exists: false },
      }]);
      res.json({ updated: true, id, status: nextStatus });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not update appointment." });
    }
  });

  app.put("/api/admin/appointments/:id/assign", authenticate, adminOnly, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const id = safeString(req.params.id, 100);
      const specialistUid = safeString(req.body?.specialistUid, 128);
      if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) ||
          !specialistUid || !/^[a-zA-Z0-9_-]+$/.test(specialistUid)) {
        throw new ApiError(400, "Appointment ID and specialist UID are required.");
      }
      const specialistProfile = await firestoreGet(authReq.firebaseIdToken!, "users/" + encodeURIComponent(specialistUid));
      const specialistFields = decodeFields(specialistProfile?.fields);
      const recoveryRole = await firestoreGet(authReq.firebaseIdToken!, "recoverySpecialistRoles/" + encodeURIComponent(specialistUid));
      if (specialistFields.role !== "specialist" || specialistFields.accountStatus === "suspended" || !recoveryRole) {
        throw new ApiError(409, "The selected account is not an approved Recovery DZ specialist.");
      }
      const path = "recoveryAppointments/" + id;
      const existing = await firestoreGet(authReq.firebaseIdToken!, path);
      if (!existing) throw new ApiError(404, "Appointment not found.");
      const existingFields = decodeFields(existing.fields);
      if (existingFields.status !== "requested") {
        throw new ApiError(409, "Only open appointment requests can be assigned.");
      }
      if (typeof existingFields.assignedSpecialistUid === "string" && existingFields.assignedSpecialistUid) {
        throw new ApiError(409, "This appointment is already assigned to a specialist.");
      }
      const writeFields = { ...(existing.fields || {}) };
      delete writeFields.updatedAt;
      await firestoreCommit(authReq.firebaseIdToken!, [{
        update: {
          name: documentName(path),
          fields: { ...writeFields, assignedSpecialistUid: stringField(specialistUid) },
        },
        updateTransforms: [serverTimestamp("updatedAt")],
        currentDocument: existing.updateTime ? { updateTime: existing.updateTime } : { exists: false },
      }]);
      res.json({ assigned: true, id, specialistUid });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not assign specialist." });
    }
  });

  app.post("/api/appointments/:id/cancel", authenticate, async (req, res) => {
    try {
      const authReq = req as RequestWithAuth;
      const id = safeString(req.params.id, 100);
      if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) throw new ApiError(400, "Appointment ID is invalid.");
      const path = "recoveryAppointments/" + id;
      const existing = await firestoreGet(authReq.firebaseIdToken!, path);
      if (!existing) throw new ApiError(404, "Appointment not found.");
      const fields = decodeFields(existing.fields);
      if (fields.createdByUid !== authReq.firebaseUser!.uid) throw new ApiError(403, "You can only cancel your own request.");
      if (!canTransitionAppointment(fields.status as "requested" | "accepted" | "declined" | "completed" | "cancelled", "cancelled", "owner")) {
        throw new ApiError(409, "This appointment can no longer be cancelled.");
      }
      const existingFields = { ...(existing.fields || {}) };
      delete existingFields.updatedAt;
      await firestoreCommit(authReq.firebaseIdToken!, [{
        update: {
          name: documentName(path),
          fields: { ...existingFields, status: stringField("cancelled") },
        },
        updateTransforms: [serverTimestamp("updatedAt")],
        currentDocument: existing.updateTime ? { updateTime: existing.updateTime } : { exists: false },
      }]);
      res.json({ cancelled: true, id });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Could not cancel appointment." });
    }
  });

  app.post("/api/assistant", authenticate, async (req, res) => {
    try {
      const message = safeString(req.body?.message, 1200);
      const language = ["ar", "fr", "en"].includes(req.body?.language) ? req.body.language : "ar";
      if (!message) throw new ApiError(400, "Message must contain 1 to 1200 characters.");
      if (!HAS_GEMINI_KEY) throw new ApiError(503, "Educational assistant is not configured.");
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: message,
        config: {
          systemInstruction: distillPrompt + "\nRespond in " + language + ". Limit the answer to platform navigation and general service information. Do not ask for personal details.",
          maxOutputTokens: 420,
        },
      });
      res.json({ reply: response.text?.trim() || "" });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Assistant request failed." });
    }
  });

  app.post("/api/calm-card", authenticate, async (req, res) => {
    try {
      const themeValue = safeString(req.body?.theme, 60) || "hope";
      const theme = ["hope", "patience", "new_step", "self_care"].includes(themeValue)
        ? themeValue
        : "hope";
      const language = ["ar", "fr", "en"].includes(req.body?.language) ? req.body.language : "ar";
      if (!HAS_GEMINI_KEY) throw new ApiError(503, "Calm-card generator is not configured.");
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: "Create a brief, hopeful, non-clinical affirmation card about: " + theme +
          ". Return JSON with headline and subline, in language " + language + ".",
        config: {
          systemInstruction: distillPrompt + " Never make health claims. Return valid JSON only.",
          responseMimeType: "application/json",
          maxOutputTokens: 240,
        },
      });
      let card: { headline?: string; subline?: string } = {};
      try {
        card = JSON.parse(response.text || "{}") as typeof card;
      } catch {
        throw new ApiError(502, "Card generator returned invalid JSON.");
      }
      const headline = safeString(card.headline, 120);
      const subline = safeString(card.subline, 240);
      if (!headline || !subline) throw new ApiError(502, "Card generator returned incomplete content.");
      res.json({ headline, subline });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      res.status(status).json({ error: error instanceof Error ? error.message : "Card generation failed." });
    }
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const parserError = Boolean(error && typeof error === "object" &&
      "type" in error && (error as { type?: unknown }).type === "entity.parse.failed");
    const oversizedBody = Boolean(error && typeof error === "object" &&
      "type" in error && (error as { type?: unknown }).type === "entity.too.large");
    const status = error instanceof ApiError ? error.status : parserError ? 400 : oversizedBody ? 413 : 500;
    const message = parserError ? "Request body contains invalid JSON."
      : oversizedBody ? "Request body exceeds the 1 MB limit."
      : error instanceof Error ? error.message : "Unexpected server error.";
    res.status(status).json({ error: message });
  });

  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const app = createApp();
  app.listen(PORT, "0.0.0.0", () => {
    process.stdout.write("Recovery DZ API listening on port " + PORT + "\n");
  });
}
