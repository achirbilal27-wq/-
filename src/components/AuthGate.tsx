import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Leaf, LoaderCircle, Mail, UserRound } from "lucide-react";
import {
  FirebaseServiceError,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
} from "../lib/firebaseRest";
import type { AuthSession } from "../lib/firebaseRest";

type AuthMode = "signin" | "signup";

function authErrorMessage(error: unknown): string {
  const code =
    error instanceof FirebaseServiceError
      ? error.code
      : error instanceof Error
      ? error.message
      : "UNKNOWN_ERROR";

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
  };

  return messages[code] || "تعذر إكمال العملية. تحقق من البيانات وإعدادات Firebase ثم أعد المحاولة.";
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
  const [notice, setNotice] = useState("");

  const isSignup = mode === "signup";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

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
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("أدخل بريدك الإلكتروني أولاً لإرسال رابط إعادة التعيين.");
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setNotice("إن كان البريد مسجلاً، فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور.");
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      dir="rtl"
      lang="ar"
      className="min-h-screen bg-[#F3F8F7] px-4 py-10 flex items-center justify-center"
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
                setError("");
                setNotice("");
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors ${!isSignup ? "bg-white text-[#0D6241] shadow-sm" : "text-[#60757B]"}`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError("");
                setNotice("");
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
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#F0D0D0] bg-[#FFF6F5] p-3 text-sm leading-6 text-[#933D39]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-1" />
                <span>{error}</span>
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6241] hover:bg-[#0A5136] disabled:opacity-55 disabled:cursor-not-allowed py-3.5 text-sm font-extrabold text-white shadow-md shadow-[#0D6241]/15 transition-colors"
            >
              {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : null}
              {busy ? "جارٍ المعالجة..." : isSignup ? "إنشاء الحساب" : "تسجيل الدخول"}
            </button>
          </form>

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
