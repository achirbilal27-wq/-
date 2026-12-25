const runtimeEnv = import.meta.env;

const FIREBASE_API_KEY =
  runtimeEnv.VITE_FIREBASE_API_KEY || "AIzaSyCw2IwWtxjsz9H_ORJmmjJViM5cPvFQCu8";
export const FIREBASE_PROJECT_ID =
  runtimeEnv.VITE_FIREBASE_PROJECT_ID || "gen-lang-client-0599184832";
const FIREBASE_DATABASE_ID =
  runtimeEnv.VITE_FIREBASE_DATABASE_ID ||
  "ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64";
const FIREBASE_AUTH_DOMAIN =
  runtimeEnv.VITE_FIREBASE_AUTH_DOMAIN || `${FIREBASE_PROJECT_ID}.firebaseapp.com`;

const SESSION_KEY = "recovery_dz_firebase_session_v1";
const AUTH_BASE_URL = "https://identitytoolkit.googleapis.com/v1";
const TOKEN_URL = "https://securetoken.googleapis.com/v1/token";
const FIRESTORE_BASE_URL =
  "https://firestore.googleapis.com/v1/projects/" +
  encodeURIComponent(FIREBASE_PROJECT_ID) +
  "/databases/" +
  encodeURIComponent(FIREBASE_DATABASE_ID) +
  "/documents";

// Bound Firebase network requests so slow/offline connections cannot leave
// authentication and the application startup flow waiting indefinitely.
async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 12_000
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export interface AuthSession {
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface IdentityToolkitResponse {
  localId?: string;
  email?: string;
  displayName?: string;
  idToken?: string;
  refreshToken?: string;
  expiresIn?: string;
  emailVerified?: boolean;
  error?: { message?: string };
  users?: Array<{
    localId?: string;
    email?: string;
    displayName?: string;
    emailVerified?: boolean;
    disabled?: boolean;
  }>;
}

interface FirestoreDocument {
  name?: string;
  updateTime?: string;
  fields?: Record<string, Record<string, unknown>>;
}

export class FirebaseServiceError extends Error {
  code: string;

  constructor(code: string, message?: string) {
    super(message || code);
    this.name = "FirebaseServiceError";
    this.code = code;
  }
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function firebaseErrorCode(payload: Record<string, unknown>): string {
  const error = payload.error;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message?: unknown }).message || "UNKNOWN_ERROR");
  }
  return "UNKNOWN_ERROR";
}

async function identityRequest(
  endpoint: string,
  body: Record<string, unknown>
): Promise<IdentityToolkitResponse> {
  const response = await fetchWithTimeout(
    AUTH_BASE_URL + "/" + endpoint + "?key=" + encodeURIComponent(FIREBASE_API_KEY),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  const payload = await readJson(response);
  if (!response.ok) {
    const code = firebaseErrorCode(payload);
    throw new FirebaseServiceError(code);
  }
  return payload as IdentityToolkitResponse;
}

function storeSession(session: AuthSession): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    throw new FirebaseServiceError("SESSION_STORAGE_UNAVAILABLE");
  }
}

let firebaseAuthPromise: Promise<import("firebase/auth").Auth> | null = null;
let firebaseAuthInstance: import("firebase/auth").Auth | null = null;

async function getFirebaseAuth(): Promise<import("firebase/auth").Auth> {
  if (firebaseAuthInstance) return firebaseAuthInstance;
  if (!firebaseAuthPromise) {
    firebaseAuthPromise = (async () => {
      const [{ getApps, initializeApp }, { getAuth }] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
      ]);
      const appName = "recovery-dz-google-auth";
      const existing = getApps().find((app) => app.name === appName);
      const app =
        existing ||
        initializeApp(
          {
            apiKey: FIREBASE_API_KEY,
            authDomain: FIREBASE_AUTH_DOMAIN,
            projectId: FIREBASE_PROJECT_ID,
          },
          appName
        );
      firebaseAuthInstance = getAuth(app);
      return firebaseAuthInstance;
    })();
  }
  try {
    return await firebaseAuthPromise;
  } catch (error) {
    firebaseAuthPromise = null;
    throw error;
  }
}

export function clearAuthSession(): void {
  const storage = getSessionStorage();
  try {
    storage?.removeItem(SESSION_KEY);
  } catch {
    // The user is still signed out in application state.
  }
  if (firebaseAuthInstance) {
    import("firebase/auth")
      .then(({ signOut }) => signOut(firebaseAuthInstance!))
      .catch(() => {
        // Ignore SDK sign-out errors after clearing local session state.
      });
  }
}

async function firestoreRequest(
  path: string,
  idToken: string,
  init: RequestInit = {},
  allowMissing = false
): Promise<Record<string, unknown> | null> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", "Bearer " + idToken);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetchWithTimeout(FIRESTORE_BASE_URL + "/" + path, {
    ...init,
    headers,
  });
  if (allowMissing && response.status === 404) return null;

  const payload = await readJson(response);
  if (!response.ok) {
    throw new FirebaseServiceError(
      firebaseErrorCode(payload),
      "Firestore request failed: " + firebaseErrorCode(payload)
    );
  }
  return payload;
}

async function commitWrites(
  idToken: string,
  writes: Record<string, unknown>[]
): Promise<void> {
  if (writes.length === 0) return;
  await firestoreRequest(
    ":commit",
    idToken,
    {
      method: "POST",
      body: JSON.stringify({ writes }),
    }
  );
}

function encodeString(value: string): Record<string, string> {
  return { stringValue: value };
}

async function ensureUserProfile(
  session: AuthSession,
  consentGranted: boolean
): Promise<boolean> {
  const userPath = "users/" + encodeURIComponent(session.uid);
  const existing = await firestoreRequest(userPath, session.idToken, {}, true);
  if (existing) return true;

  const documentName =
    "projects/" +
    FIREBASE_PROJECT_ID +
    "/databases/" +
    FIREBASE_DATABASE_ID +
    "/documents/" +
    userPath;

  const fields: Record<string, Record<string, unknown>> = {
    uid: encodeString(session.uid),
    pseudonym: encodeString(session.displayName.slice(0, 80)),
    role: encodeString("recovering"),
    preferredLanguage: encodeString("ar"),
    disguiseMode: { booleanValue: false },
    showDayCounter: { booleanValue: true },
    showBadges: { booleanValue: true },
    consentDataProcessing: { booleanValue: consentGranted },
    consentFamilyShare: { booleanValue: false },
    consentSpecialistShare: { booleanValue: false },
    accountStatus: encodeString("active"),
  };

  await commitWrites(session.idToken, [
    {
      update: { name: documentName, fields },
      updateTransforms: [
        { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
        { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
      ],
      currentDocument: { exists: false },
    },
  ]);
  return true;
}

function makeSession(
  result: IdentityToolkitResponse,
  fallbackEmail: string
): AuthSession {
  if (!result.localId || !result.idToken || !result.refreshToken) {
    throw new FirebaseServiceError("INVALID_AUTH_RESPONSE");
  }

  const email = result.email || fallbackEmail;
  const displayName =
    result.displayName?.trim() ||
    (email.includes("@") ? email.slice(0, email.indexOf("@")) : "عضو Recovery DZ");

  return {
    uid: result.localId,
    email,
    displayName: displayName.slice(0, 80),
    idToken: result.idToken,
    refreshToken: result.refreshToken,
    expiresAt: Date.now() + Number(result.expiresIn || "3600") * 1000,
  };
}

async function sendVerificationEmail(idToken: string): Promise<void> {
  await identityRequest("accounts:sendOobCode", {
    requestType: "VERIFY_EMAIL",
    idToken,
  });
}

export async function registerWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<void> {
  const displayName = input.displayName.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase();

  const created = await identityRequest("accounts:signUp", {
    email,
    password: input.password,
    returnSecureToken: true,
  });

  if (!created.idToken) {
    throw new FirebaseServiceError("INVALID_AUTH_RESPONSE");
  }

  let idToken = created.idToken;
  try {
    const updated = await identityRequest("accounts:update", {
      idToken,
      displayName,
      returnSecureToken: true,
    });
    idToken = updated.idToken || idToken;
  } catch {
    // The verification email can still be sent if the optional display-name update fails.
  }

  try {
    await sendVerificationEmail(idToken);
  } catch {
    throw new FirebaseServiceError("VERIFY_SEND_FAILED");
  }
}

export async function signInWithEmail(
  emailValue: string,
  password: string,
  consentGranted: boolean
): Promise<AuthSession> {
  const email = emailValue.trim().toLowerCase();
  const result = await identityRequest("accounts:signInWithPassword", {
    email,
    password,
    returnSecureToken: true,
  });

  if (!result.idToken) {
    throw new FirebaseServiceError("INVALID_AUTH_RESPONSE");
  }

  // signInWithPassword does not reliably include emailVerified in its response.
  // Fetch the canonical account record before allowing any Firestore access.
  const accountInfo = await identityRequest("accounts:lookup", {
    idToken: result.idToken,
  });
  const verifiedAccount = accountInfo.users?.[0];

  if (!verifiedAccount || verifiedAccount.disabled) {
    throw new FirebaseServiceError("USER_DISABLED");
  }

  if (!verifiedAccount.emailVerified) {
    try {
      await sendVerificationEmail(result.idToken);
    } catch {
      // Keep the verification-required result even if resend is temporarily unavailable.
    }
    throw new FirebaseServiceError("EMAIL_NOT_VERIFIED");
  }

  const session = makeSession(
    {
      ...result,
      email: result.email || verifiedAccount.email,
      displayName: result.displayName || verifiedAccount.displayName,
    },
    email
  );
  await ensureUserProfile(session, consentGranted);
  storeSession(session);
  return session;
}

export async function signInWithGoogle(
  consentGranted: boolean
): Promise<AuthSession> {
  let result: import("firebase/auth").UserCredential;
  try {
    const [auth, { GoogleAuthProvider, signInWithPopup, signOut }] =
      await Promise.all([getFirebaseAuth(), import("firebase/auth")]);
    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    provider.setCustomParameters({ prompt: "select_account" });
    result = await signInWithPopup(auth, provider);

    if (!result.user.emailVerified) {
      await signOut(auth).catch(() => {});
      throw new FirebaseServiceError("EMAIL_NOT_VERIFIED");
    }
  } catch (error) {
    if (error instanceof FirebaseServiceError) throw error;
    const rawCode =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code || "")
        : "";
    throw new FirebaseServiceError(rawCode || "GOOGLE_SIGN_IN_FAILED");
  }

  const user = result.user;
  const tokenResult = await user.getIdTokenResult();
  const expiresAt = Date.parse(tokenResult.expirationTime);
  const email = (user.email || "").trim().toLowerCase();
  const displayName = (
    user.displayName?.trim() ||
    (email.includes("@") ? email.slice(0, email.indexOf("@")) : "عضو Recovery DZ")
  ).slice(0, 80);

  if (!user.uid || !tokenResult.token || !user.refreshToken) {
    throw new FirebaseServiceError("INVALID_AUTH_RESPONSE");
  }

  const session: AuthSession = {
    uid: user.uid,
    email,
    displayName,
    idToken: tokenResult.token,
    refreshToken: user.refreshToken,
    expiresAt: Number.isFinite(expiresAt) ? expiresAt : Date.now() + 3600 * 1000,
  };

  await ensureUserProfile(session, consentGranted);
  storeSession(session);
  return session;
}

export async function sendPasswordReset(emailValue: string): Promise<void> {
  await identityRequest("accounts:sendOobCode", {
    requestType: "PASSWORD_RESET",
    email: emailValue.trim().toLowerCase(),
  });
}

export async function restoreAuthSession(): Promise<AuthSession | null> {
  const storage = getSessionStorage();
  if (!storage) return null;

  let saved: AuthSession | null = null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    saved = JSON.parse(raw) as AuthSession;
  } catch {
    clearAuthSession();
    return null;
  }

  if (
    !saved?.uid ||
    !saved.idToken ||
    !saved.refreshToken ||
    !saved.email ||
    !Number.isFinite(saved.expiresAt)
  ) {
    clearAuthSession();
    return null;
  }

  if (saved.expiresAt > Date.now() + 60_000) return saved;

  try {
    const form = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: saved.refreshToken,
    });
    const response = await fetchWithTimeout(
      TOKEN_URL + "?key=" + encodeURIComponent(FIREBASE_API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );
    const payload = await readJson(response);
    if (!response.ok) throw new FirebaseServiceError(firebaseErrorCode(payload));

    const refreshed: AuthSession = {
      ...saved,
      idToken: String(payload.id_token || ""),
      refreshToken: String(payload.refresh_token || saved.refreshToken),
      uid: String(payload.user_id || saved.uid),
      expiresAt: Date.now() + Number(payload.expires_in || "3600") * 1000,
    };
    if (!refreshed.idToken) throw new FirebaseServiceError("TOKEN_REFRESH_FAILED");
    storeSession(refreshed);
    return refreshed;
  } catch {
    clearAuthSession();
    return null;
  }
}

export async function getAdminAccess(session: AuthSession): Promise<boolean> {
  if (session.email.trim().toLowerCase() === "achirbilal10@gmail.com") return true;
  try {
    const adminDoc = await firestoreRequest(
      "admins/" + encodeURIComponent(session.uid),
      session.idToken,
      {},
      true
    );
    if (adminDoc) return true;

    const cmsRole = await firestoreRequest(
      "cmsRoles/" + encodeURIComponent(session.uid),
      session.idToken,
      {},
      true
    );
    const cmsFields = cmsRole?.fields as
      | Record<string, { stringValue?: string }>
      | undefined;
    return cmsFields?.role?.stringValue === "admin";
  } catch {
    return false;
  }
}


export type RecoveryCmsStateKey = "draft" | "published";

export interface RecoveryCmsSnapshot {
  payload: unknown;
  revision: number;
}

export interface RecoveryCmsVersion {
  id: string;
  revision: number;
  createdAt: string;
  actorUid: string;
}

function recoveryCmsDocumentName(stateKey: RecoveryCmsStateKey): string {
  return "projects/" + FIREBASE_PROJECT_ID +
    "/databases/" + FIREBASE_DATABASE_ID +
    "/documents/recoveryCmsState/" + stateKey;
}

function recoveryCmsRevision(document: FirestoreDocument | null): number {
  const raw = document?.fields?.revision?.integerValue;
  const revision = typeof raw === "string" ? Number(raw) : Number.NaN;
  return Number.isSafeInteger(revision) && revision >= 0 ? revision : 0;
}

function recoveryCmsPayload(document: FirestoreDocument | null): unknown {
  const raw = document?.fields?.payloadJson?.stringValue;
  if (typeof raw !== "string" || raw.length > 950000) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new FirebaseServiceError("INVALID_RECOVERY_CMS_JSON", "بيانات إدارة المنصة المخزنة غير صالحة.");
  }
}

export async function loadRecoveryCmsState(
  session: AuthSession,
  stateKey: RecoveryCmsStateKey
): Promise<RecoveryCmsSnapshot> {
  const document = await firestoreRequest(
    "recoveryCmsState/" + stateKey,
    session.idToken,
    {},
    true
  ) as unknown as FirestoreDocument | null;
  return {
    payload: recoveryCmsPayload(document),
    revision: recoveryCmsRevision(document),
  };
}

export async function saveRecoveryCmsDraft(
  session: AuthSession,
  payload: unknown,
  centerIds: string[],
  expectedRevision: number
): Promise<{ saved: true; revision: number }> {
  const payloadJson = JSON.stringify(payload);
  if (typeof payloadJson !== "string" || payloadJson.length > 900000) {
    throw new FirebaseServiceError("RECOVERY_CMS_TOO_LARGE", "حجم مسودة المنصة يتجاوز الحد الآمن للحفظ.");
  }
  if (!Array.isArray(centerIds) || centerIds.length > 500 ||
      !centerIds.every((id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id))) {
    throw new FirebaseServiceError("INVALID_RECOVERY_CMS_CENTERS", "قائمة المراكز غير صالحة.");
  }
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    throw new FirebaseServiceError("INVALID_RECOVERY_CMS_REVISION", "رقم إصدار المسودة غير صالح.");
  }

  const current = await firestoreRequest(
    "recoveryCmsState/draft",
    session.idToken,
    {},
    true
  ) as unknown as FirestoreDocument | null;
  const currentRevision = recoveryCmsRevision(current);
  if (currentRevision !== expectedRevision) {
    throw new FirebaseServiceError("RECOVERY_CMS_CONFLICT", "تغيّرت المسودة في جلسة أخرى. أعد تحميلها قبل الحفظ.");
  }

  const revision = currentRevision + 1;
  await commitWrites(session.idToken, [{
    update: {
      name: recoveryCmsDocumentName("draft"),
      fields: {
        stateKey: encodeString("draft"),
        schemaVersion: { integerValue: "1" },
        revision: { integerValue: String(revision) },
        payloadJson: encodeString(payloadJson),
        centerIds: { arrayValue: { values: centerIds.map((id) => ({ stringValue: id })) } },
        updatedBy: encodeString(session.uid),
      },
    },
    updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
    currentDocument: current?.updateTime
      ? { updateTime: current.updateTime }
      : { exists: false },
  }]);
  return { saved: true, revision };
}

export async function loadRecoveryCmsVersions(session: AuthSession): Promise<RecoveryCmsVersion[]> {
  const response = await firestoreRequest("recoveryCmsVersions?pageSize=50", session.idToken) as Record<string, unknown>;
  const documents = Array.isArray(response.documents) ? response.documents as FirestoreDocument[] : [];
  return documents.map((document) => {
    const fields = document.fields || {};
    const name = typeof document.name === "string" ? document.name : "";
    return {
      id: name.split("/").pop() || "",
      revision: Number(fields.revision?.integerValue || 0),
      createdAt: String(fields.createdAt?.timestampValue || ""),
      actorUid: String(fields.actorUid?.stringValue || ""),
    };
  }).filter((version) => /^[a-f0-9]{32}$/.test(version.id) && Number.isSafeInteger(version.revision))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function restoreRecoveryCmsVersion(
  session: AuthSession,
  versionId: string,
  expectedRevision: number
): Promise<{ saved: true; revision: number }> {
  if (!/^[a-f0-9]{32}$/.test(versionId)) {
    throw new FirebaseServiceError("INVALID_RECOVERY_CMS_VERSION", "معرّف الإصدار غير صالح.");
  }
  const document = await firestoreRequest(
    "recoveryCmsVersions/" + versionId,
    session.idToken,
    {},
    true
  ) as unknown as FirestoreDocument | null;
  const payload = recoveryCmsPayload(document);
  if (!document || !payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new FirebaseServiceError("RECOVERY_CMS_VERSION_MISSING", "الإصدار المطلوب غير موجود أو غير صالح.");
  }
  const content = (payload as { content?: unknown }).content;
  const centers = content && typeof content === "object" && !Array.isArray(content)
    ? (content as { centers?: unknown }).centers : null;
  const centerIds = Array.isArray(centers)
    ? centers.map((center) => center && typeof center === "object" ? (center as { id?: unknown }).id : null)
    : [];
  if (!centerIds.every((id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id))) {
    throw new FirebaseServiceError("INVALID_RECOVERY_CMS_VERSION", "بيانات المراكز في الإصدار غير صالحة.");
  }
  return saveRecoveryCmsDraft(session, payload, centerIds as string[], expectedRevision);
}

export async function publishRecoveryCmsDraft(
  session: AuthSession
): Promise<{ published: true; revision: number }> {
  const draft = await firestoreRequest(
    "recoveryCmsState/draft",
    session.idToken,
    {},
    true
  ) as unknown as FirestoreDocument | null;
  const payload = recoveryCmsPayload(draft);
  const revision = recoveryCmsRevision(draft);
  if (!draft || !payload || revision < 1) {
    throw new FirebaseServiceError("RECOVERY_CMS_DRAFT_MISSING", "لا توجد مسودة صالحة للنشر.");
  }

  const centerIds = draft.fields?.centerIds;
  const published = await firestoreRequest(
    "recoveryCmsState/published",
    session.idToken,
    {},
    true
  ) as unknown as FirestoreDocument | null;
  const auditId = globalThis.crypto.randomUUID().replace(/-/g, "");
  const versionId = globalThis.crypto.randomUUID().replace(/-/g, "");
  const writes: Record<string, unknown>[] = [
    {
      update: {
        name: recoveryCmsDocumentName("published"),
        fields: {
          stateKey: encodeString("published"),
          schemaVersion: { integerValue: "1" },
          revision: { integerValue: String(revision) },
          payloadJson: draft.fields?.payloadJson,
          centerIds: centerIds || { arrayValue: { values: [] } },
          updatedBy: encodeString(session.uid),
        },
      },
      updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: published?.updateTime
        ? { updateTime: published.updateTime }
        : { exists: false },
    },
    {
      update: {
        name: "projects/" + FIREBASE_PROJECT_ID +
          "/databases/" + FIREBASE_DATABASE_ID +
          "/documents/recoveryCmsVersions/" + versionId,
        fields: {
          versionId: encodeString(versionId),
          revision: { integerValue: String(revision) },
          payloadJson: draft.fields?.payloadJson,
          actorUid: encodeString(session.uid),
        },
      },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    },
    {
      update: {
        name: "projects/" + FIREBASE_PROJECT_ID +
          "/databases/" + FIREBASE_DATABASE_ID +
          "/documents/recoveryCmsAuditLogs/" + auditId,
        fields: {
          actorUid: encodeString(session.uid),
          action: encodeString("publish_cms"),
          targetType: encodeString("cmsState"),
          targetId: encodeString("published"),
        },
      },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    },
  ];
  await commitWrites(session.idToken, writes);
  return { published: true, revision };
}

export async function loadModuleProgress(
  session: AuthSession
): Promise<string[]> {
  const response = await firestoreRequest(
    "users/" +
      encodeURIComponent(session.uid) +
      "/moduleProgress?pageSize=100",
    session.idToken
  );

  const documents = (response?.documents as FirestoreDocument[] | undefined) || [];
  return documents
    .map((document) => {
      const value = document.fields?.moduleKey?.stringValue;
      return typeof value === "string" ? value : "";
    })
    .filter(Boolean);
}

function getProgramKey(moduleKey: string): string {
  if (moduleKey.startsWith("fam-")) return "family";
  if (moduleKey.startsWith("rel-")) return "recovery";
  if (moduleKey.startsWith("men-")) return "psych_support";
  if (moduleKey.startsWith("lif-")) return "life_project";
  throw new FirebaseServiceError("UNKNOWN_MODULE_KEY");
}

export async function syncModuleProgress(
  session: AuthSession,
  completedModuleKeys: string[]
): Promise<void> {
  const path =
    "users/" +
    encodeURIComponent(session.uid) +
    "/moduleProgress?pageSize=100";
  const response = await firestoreRequest(path, session.idToken);
  const documents = (response?.documents as FirestoreDocument[] | undefined) || [];

  const existing = new Map<string, string>();
  for (const document of documents) {
    const moduleKey = document.fields?.moduleKey?.stringValue;
    const name = document.name;
    if (typeof moduleKey === "string" && typeof name === "string") {
      existing.set(moduleKey, name);
    }
  }

  const desired = new Set(completedModuleKeys);
  const writes: Record<string, unknown>[] = [];

  for (const [moduleKey, documentName] of existing) {
    if (!desired.has(moduleKey)) {
      writes.push({ delete: documentName });
    }
  }

  for (const moduleKey of desired) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(moduleKey)) {
      throw new FirebaseServiceError("INVALID_MODULE_KEY");
    }
    if (existing.has(moduleKey)) continue;

    const documentName =
      "projects/" +
      FIREBASE_PROJECT_ID +
      "/databases/" +
      FIREBASE_DATABASE_ID +
      "/documents/users/" +
      session.uid +
      "/moduleProgress/" +
      moduleKey;

    writes.push({
      update: {
        name: documentName,
        fields: {
          uid: encodeString(session.uid),
          programKey: encodeString(getProgramKey(moduleKey)),
          moduleKey: encodeString(moduleKey),
          status: encodeString("completed"),
        },
      },
      updateTransforms: [
        { fieldPath: "completedAt", setToServerValue: "REQUEST_TIME" },
      ],
    });
  }

  await commitWrites(session.idToken, writes);
}