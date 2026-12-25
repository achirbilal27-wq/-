import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, Check, CheckCircle2, Copy, ExternalLink, KeyRound, Leaf, LoaderCircle, Mail, UserRound } from "lucide-react";
import {
  FIREBASE_PROJECT_ID,
  FirebaseServiceError,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from "../lib/firebaseRest";
import type { AuthSession } from "../lib/firebaseRest";

type AuthMode = "signin" | "signup";

function extractAuthErrorCode(error: unknown): string {
  return error instanceof FirebaseServiceError
    ? error.code
    : error instanceof Error
    ? error.message
    : "UNKNOWN_ERROR";
}

function authErrorMessage(code: string): string {

  const messages: Record<string, string> = {
    EMAIL_EXISTS: "هذا البريد الإلكتروني مسجل من قبل. سجّل الدخول بدل إنشاء حساب جديد.",
    INVALID_EMAIL: "صيغة البريد الإلكتروني غير صحيحة.",
    WEAK_PASSWORD: "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.",
    INVALID_LOGIN_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    EMAIL_NOT_FOUND: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    INVALID_PASSWORD: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    EMAIL_NOT_VERIFIED: "يجب تأكيد البريد الإلكتروني أولاً. أُعيد إرسال رسالة التأكيد إن أمكن.",
    VERIFY_SEND_FAILED: "تم إنشاء الحساب، لكن تعذر إرسال رسالة التأكيد. استخدم إعادة تعيين كلمة المرور أو أعد المحاولة لاحقاً.",
    TOO_MANY_ATTEMPTS_TRY_LATER: "محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.",
    OPERATION_NOT_ALLOWED: "تسجيل البريد وكلمة المرور غير مفعّل بعد في إعدادات Firebase Authentication.",
    USER_DISABLED: "هذا الحساب غير متاح حالياً.",
    INVALID_API_KEY: "إعداد Firebase غير صحيح. راجع مفتاح الواجهة في إعدادات المشروع.",
    PROJECT_NOT_FOUND: "مشروع Firebase المحدد غير موجود أو غير متاح.",
    PERMISSION_DENIED: "تم تسجيل الدخول، لكن قواعد Firestore لا تسمح بإنشاء ملف الحساب.",
    SESSION_STORAGE_UNAVAILABLE: "تعذر حفظ جلسة الدخول في هذا المتصفح.",
    NETWORK_ERROR: "تعذر الاتصال بالخدمة. تحقق من الإنترنت ثم أعد المحاولة.",
    "auth/popup-closed-by-user": "تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إكمال العملية.",
    "auth/cancelled-popup-request": "تم إلغاء طلب تسجيل الدخول السابق. حاول مجدداً.",
    "auth/popup-blocked": "حظر المتصفح نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.",
    "auth/unauthorized-domain": "هذا النطاق غير مضاف بعد ضمن النطاقات المصرّح بها في إعدادات المصادقة.",
    "auth/operation-not-allowed": "تسجيل الدخول بحساب Google غير مفعّل بعد في إعدادات المصادقة.",
    "auth/account-exists-with-different-credential": "يوجد حساب مسجل بهذا البريد الإلكتروني بطريقة دخول أخرى. استخدم البريد وكلمة المرور.",
    "auth/network-request-failed": "تعذر الاتصال بخدمة Google. تحقق من الإنترنت ثم أعد المحاولة.",
    "auth/user-disabled": "هذا الحساب غير متاح حالياً.",
    GOOGLE_SIGN_IN_FAILED: "تعذر إكمال تسجيل الدخول بحساب Google. تحقق من إعدادات Firebase ثم أعد المحاولة.",
  };

  return messages[code] || "تعذر إكمال العملية. تحقق من البيانات وإعدادات Firebase ثم أعد المحاولة.";
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthGate({
  onAuthenticated,
}: {
  onAuthenticated: (session: AuthSession) => void | Promise<void>;
}) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedDomain, setCopiedDomain] = useState(false);

  const isSignup = mode === "signup";
  const currentHostname = typeof window !== "undefined" ? window.location.hostname : "";
  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/authentication/settings`;

  const clearFeedback = () => {
    setError("");
    setErrorCode("");
    setNotice("");
    setCopiedDomain(false);
  };

  const handleCopyHostname = async () => {
    if (!currentHostname) return;
    try {
      await navigator.clipboard.writeText(currentHostname);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = currentHostname;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopiedDomain(true);
        setTimeout(() => setCopiedDomain(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    if (!consent) {
      setError("يرجى الموافقة على حفظ بيانات الحساب والتقدم قبل المتابعة.");
      return;
    }
    if (isSignup && displayName.trim().length < 2) {
      setError("أدخل اسماً ظاهراً من حرفين على الأقل.");
      return;
    }
    if (password.length < 8) {
      setError("كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.");
      return;
    }

    setBusy(true);
    try {
      if (isSignup) {
        await registerWithEmail({ displayName, email, password });
        setMode("signin");
        setPassword("");
        setNotice("تم إنشاء الحساب. افتح رسالة التأكيد المرسلة إلى بريدك الإلكتروني، ثم سجّل الدخول.");
      } else {
        const session = await signInWithEmail(email, password, consent);
        await onAuthenticated(session);
      }
    } catch (caught) {
      const code = extractAuthErrorCode(caught);
      setErrorCode(code);
      setError(authErrorMessage(code));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearFeedback();
    if (!consent) {
      setError("يرجى الموافقة على حفظ بيانات الحساب والتقدم قبل المتابعة بحساب Google.");
      return;
    }
    setBusy(true);
    try {
      const session = await signInWithGoogle(consent);
      await onAuthenticated(session);
    } catch (caught) {
      const code = extractAuthErrorCode(caught);
      setErrorCode(code);
      setError(authErrorMessage(code));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    clearFeedback();
    if (!email.trim()) {
      setError("أدخل بريدك الإلكتروني أولاً لإرسال رابط إعادة التعيين.");
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setNotice("إن كان البريد مسجلاً، فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور.");
    } catch (caught) {
      const code = extractAuthErrorCode(caught);
      setErrorCode(code);
      setError(authErrorMessage(code));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      dir="rtl"
      lang="ar"
      className="min-h-screen bg-[#F3F8F7] px-4 pt-8 pb-16 sm:py-10 flex items-center justify-center"
    >
      <div className="w-full max-w-[440px]">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-[22px] bg-[#0D6241] text-white flex items-center justify-center mx-auto shadow-lg shadow-[#0D6241]/15">
            <Leaf className="w-8 h-8" strokeWidth={1.8} />
          </div>
          <h1 className="mt-4 text-[28px] font-black tracking-tight text-[#0C2B3C]">Recovery DZ</h1>
          <p className="mt-1 text-sm text-[#5B717A]">مساحتك الرقمية للدعم والتقدم</p>
        </div>

        <section className="rounded-[26px] border border-[#DCE8E7] bg-white p-6 sm:p-8 shadow-[0_18px_55px_-30px_rgba(9,48,55,0.35)]">
          <div className="flex rounded-2xl bg-[#F0F6F4] p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                clearFeedback();
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors ${!isSignup ? "bg-white text-[#0D6241] shadow-sm" : "text-[#60757B]"}`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                clearFeedback();
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors ${isSignup ? "bg-white text-[#0D6241] shadow-sm" : "text-[#60757B]"}`}
            >
              إنشاء حساب
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-xl font-extrabold text-[#0C2B3C]">
              {isSignup ? "إنشاء حساب جديد" : "مرحباً بعودتك"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#60757B]">
              {isSignup
                ? "أنشئ حساباً لتتمكن من حفظ تقدمك والوصول إليه من أجهزتك."
                : "سجّل الدخول للمتابعة إلى حسابك ومزامنة تقدمك."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <label className="block">
                <span className="block text-sm font-bold text-[#294754] mb-1.5">الاسم الظاهر</span>
                <span className="relative block">
                  <UserRound className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#789098]" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    minLength={2}
                    maxLength={80}
                    required
                    autoComplete="name"
                    placeholder="الاسم الذي سيظهر في حسابك"
                    className="w-full rounded-xl border border-[#D7E4E2] bg-white py-3 pe-11 ps-3 text-sm text-[#0C2B3C] outline-none focus:border-[#17904B] focus:ring-2 focus:ring-[#17904B]/10"
                  />
                </span>
              </label>
            )}

            <label className="block">
              <span className="block text-sm font-bold text-[#294754] mb-1.5">البريد الإلكتروني</span>
              <span className="relative block">
                <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#789098]" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  inputMode="email"
                  dir="ltr"
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#D7E4E2] bg-white py-3 pe-11 ps-3 text-sm text-[#0C2B3C] text-left outline-none focus:border-[#17904B] focus:ring-2 focus:ring-[#17904B]/10"
                />
              </span>
            </label>

            <label className="block">
              <span className="block text-sm font-bold text-[#294754] mb-1.5">كلمة المرور</span>
              <span className="relative block">
                <KeyRound className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#789098]" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  dir="ltr"
                  placeholder="8 أحرف على الأقل"
                  className="w-full rounded-xl border border-[#D7E4E2] bg-white py-3 pe-11 ps-3 text-sm text-[#0C2B3C] text-left outline-none focus:border-[#17904B] focus:ring-2 focus:ring-[#17904B]/10"
                />
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-xl bg-[#F5F9F8] p-3 text-xs leading-5 text-[#4F6871] cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                required
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0D6241]"
              />
              <span>
                أوافق على إنشاء الحساب وحفظ الاسم الظاهر وتقدم الوحدات التعليمية المرتبط بحسابي
                لمزامنته بين أجهزتي. لا تُرفع ملاحظات المزاج أو النصوص الشخصية في هذه المرحلة.
              </span>
            </label>

            {error && (
              <div role="alert" className="rounded-xl border border-[#F0D0D0] bg-[#FFF6F5] p-3 text-sm leading-6 text-[#933D39]">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-1" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p>{error}</p>
                    {errorCode === "auth/unauthorized-domain" && currentHostname && (
                      <div className="space-y-2 pt-1 text-xs leading-5 text-[#7A3531]">
                        <p>
                          أضف هذا النطاق في{" "}
                          <span dir="ltr" className="font-semibold">
                            Firebase Authentication &gt; Settings &gt; Authorized domains
                          </span>
                          :
                        </p>
                        <div className="flex items-center gap-2 rounded-lg border border-[#EAC6C4] bg-white px-2.5 py-2">
                          <code
                            dir="ltr"
                            className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-[#0C2B3C]"
                          >
                            {currentHostname}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyHostname}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCE8E7] bg-[#F5F9F8] px-2 py-1 text-[11px] font-bold text-[#0D6241] hover:bg-[#EAF4F0] cursor-pointer"
                          >
                            {copiedDomain ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>
                        </div>
                        <a
                          href={firebaseAuthSettingsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-bold text-[#0D6241] hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>فتح إعدادات النطاقات في Firebase Console</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {notice && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-[#CBE6D5] bg-[#F1FAF4] p-3 text-sm leading-6 text-[#216943]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !consent}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6241] hover:bg-[#0A5136] disabled:opacity-55 disabled:cursor-not-allowed py-3.5 text-sm font-extrabold text-white shadow-md shadow-[#0D6241]/15 transition-colors cursor-pointer"
            >
              {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : null}
              {busy ? "جارٍ المعالجة..." : isSignup ? "إنشاء الحساب" : "تسجيل الدخول"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-semibold text-[#7A8F96]">
            <span className="h-px flex-1 bg-[#DCE8E7]" aria-hidden="true" />
            <span>أو</span>
            <span className="h-px flex-1 bg-[#DCE8E7]" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-[#D4E2E4] bg-white hover:bg-[#F5FAF8] hover:border-[#B8D1CC] disabled:opacity-55 disabled:cursor-not-allowed py-3 px-4 text-sm font-bold text-[#0C2B3C] transition-colors cursor-pointer"
          >
            {busy ? <LoaderCircle className="w-4 h-4 animate-spin text-[#0D6241]" /> : <GoogleMark />}
            <span>
              {isSignup ? "إنشاء حساب عبر Google" : "المتابعة بحساب Google"}
            </span>
          </button>

          {!isSignup && (
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={busy}
              className="mt-4 w-full text-center text-xs font-bold text-[#0D6241] hover:underline disabled:opacity-50"
            >
              نسيت كلمة المرور؟
            </button>
          )}
        </section>

        <p className="mt-5 flex items-center justify-center gap-2 text-center text-[11px] leading-5 text-[#70848A]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#17904B]" />
          لا يُسمح للحساب بترقية نفسه إلى مشرف من واجهة المتصفح.
        </p>
      </div>
    </main>
  );
}
