import React, { useCallback, useEffect, useState } from "react";
import { assignAppointment, loadAdminAppointments, provisionSpecialist, removeSpecialistRole } from "../lib/apiClient";
import type { AppointmentRecord } from "../lib/apiClient";
import type { Language } from "../types";
import { X, RefreshCw, UserPlus, CalendarCheck, ShieldCheck } from "lucide-react";

export function AdminAppointmentsPanel({
  accessToken,
  language,
  onClose,
}: {
  accessToken: string;
  language: Language;
  onClose: () => void;
}) {
  const isArabic = language === "ar";
  const [items, setItems] = useState<AppointmentRecord[]>([]);
  const [specialistUid, setSpecialistUid] = useState("");
  const [assignmentUids, setAssignmentUids] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadAdminAppointments(accessToken);
      setItems(result.appointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحميل طلبات المواعيد.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleProvision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!specialistUid.trim() || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await provisionSpecialist(accessToken, specialistUid.trim());
      setMessage(isArabic ? "تم تفعيل صلاحية المختص لهذا الحساب." : "Specialist role provisioned.");
      setSpecialistUid("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تفعيل صلاحية المختص.");
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    const uid = specialistUid.trim();
    if (!uid || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await removeSpecialistRole(accessToken, uid);
      setMessage(
        isArabic
          ? "تم سحب اعتماد Recovery DZ وإعادة الدور السابق: " + result.restoredRole
          : "Recovery DZ role removed. Restored role: " + result.restoredRole
      );
      setSpecialistUid("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر سحب اعتماد المختص.");
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (appointment: AppointmentRecord) => {
    const uid = (assignmentUids[appointment.id] || "").trim();
    if (!uid || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await assignAppointment(accessToken, appointment.id, uid);
      setMessage(isArabic ? "تم إسناد الطلب إلى المختص." : "Request assigned to the specialist.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إسناد الطلب.");
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (status: AppointmentRecord["status"]) => {
    const ar: Record<AppointmentRecord["status"], string> = {
      requested: "قيد المراجعة",
      accepted: "مقبول",
      declined: "مرفوض",
      completed: "مكتمل",
      cancelled: "ملغى",
    };
    return isArabic ? ar[status] : status;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#071b25]/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5" dir={isArabic ? "rtl" : "ltr"}>
      <section className="w-full max-w-4xl max-h-[94vh] overflow-hidden rounded-3xl bg-[#f7fbfc] shadow-2xl border border-[#cfe1e2] flex flex-col">
        <header className="flex items-center justify-between gap-3 px-5 py-4 bg-[#0b5038] text-white">
          <div>
            <p className="text-[10px] text-emerald-100">RECOVERY DZ · WORKFLOW</p>
            <h2 className="text-lg font-extrabold">{isArabic ? "إدارة المواعيد والمختصين" : "Appointments and specialists"}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-white/10" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="overflow-y-auto p-4 sm:p-6 space-y-5">
          <form onSubmit={handleProvision} className="rounded-2xl border border-[#dbe8e9] bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-[#0c5039]">
              <ShieldCheck className="w-5 h-5" />
              <h3 className="font-extrabold">{isArabic ? "تفعيل حساب مختص" : "Provision specialist account"}</h3>
            </div>
            <p className="text-xs text-[#607782]">
              {isArabic
                ? "أدخل UID لحساب موثّق موجود في Firebase Authentication. لا تستخدم البريد أو الاسم بدل UID."
                : "Enter the UID of an existing verified Firebase Authentication account."}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={specialistUid}
                onChange={(event) => setSpecialistUid(event.target.value)}
                maxLength={128}
                required
                placeholder="Firebase UID"
                className="flex-1 rounded-xl border border-[#ccdcde] bg-[#f7fbfc] px-3 py-2.5 text-sm font-mono"
              />
                      <div className="flex gap-2">
                <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d6241] text-white px-4 py-2.5 text-sm font-bold disabled:opacity-50">
                  <UserPlus className="w-4 h-4" />{isArabic ? "تفعيل الدور" : "Grant role"}
                </button>
                <button type="button" onClick={() => void handleRevoke()} disabled={busy || !specialistUid.trim()} className="rounded-xl bg-[#f9eceb] text-[#9c3434] px-4 py-2.5 text-sm font-bold disabled:opacity-50">
                  {isArabic ? "سحب الاعتماد" : "Revoke"}
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-2xl border border-[#dbe8e9] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#0c5039]">
                <CalendarCheck className="w-5 h-5" />
                <h3 className="font-extrabold">{isArabic ? "طلبات الزيارة" : "Visit requests"}</h3>
                <span className="text-xs text-[#607782]">({items.length})</span>
              </div>
              <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef5f5] px-3 py-2 text-xs font-bold text-[#31515d] disabled:opacity-50">
                <RefreshCw className={"w-3.5 h-3.5 " + (loading ? "animate-spin" : "")} />
                {isArabic ? "تحديث" : "Refresh"}
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-[#607782]">{isArabic ? "جارٍ تحميل الطلبات..." : "Loading requests..."}</p>
            ) : items.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#607782]">{isArabic ? "لا توجد طلبات مسجلة حالياً." : "No requests have been submitted yet."}</p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <article key={item.id} className="rounded-xl border border-[#e1ebeb] bg-[#fbfdfd] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-sm text-[#0c2b3c]">{item.centerName}</h4>
                      <span className="rounded-full bg-[#e9f4ee] px-2.5 py-1 text-[10px] font-bold text-[#0d6241]">{statusLabel(item.status)}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-[#4b6472]">
                      <p>{isArabic ? "الاسم المستعار:" : "Alias:"} {item.contactAlias}</p>
                      <p>{isArabic ? "رقم التواصل:" : "Phone:"} {item.contactPhone}</p>
                      <p className="font-mono break-all">{isArabic ? "صاحب الطلب:" : "Owner UID:"} {item.createdByUid}</p>
                      <p className="font-mono break-all">{isArabic ? "المختص الحالي:" : "Assigned UID:"} {item.assignedSpecialistUid || (isArabic ? "غير مسند" : "Unassigned")}</p>
                    </div>
                    {item.status === "requested" && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          value={assignmentUids[item.id] || ""}
                          onChange={(event) => setAssignmentUids((previous) => ({ ...previous, [item.id]: event.target.value }))}
                          maxLength={128}
                          placeholder={isArabic ? "UID المختص" : "Specialist UID"}
                          className="flex-1 rounded-lg border border-[#ccdcde] px-3 py-2 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAssign(item)}
                          disabled={busy || !assignmentUids[item.id]?.trim()}
                          className="rounded-lg bg-[#0d6241] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          {isArabic ? "إسناد الطلب" : "Assign request"}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          {message && <p role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{message}</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{error}</p>}
        </div>
      </section>
    </div>
  );
}
