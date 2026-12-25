import React, { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import {
  loadSpecialistAppointments,
  updateSpecialistAppointment,
} from "../lib/apiClient";
import type { AppointmentRecord } from "../lib/apiClient";
import type { Language } from "../types";

export function SpecialistInbox({
  accessToken,
  language,
}: {
  accessToken: string;
  language: Language;
}) {
  const isArabic = language === "ar";
  const [items, setItems] = useState<AppointmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadSpecialistAppointments(accessToken);
      setItems(result.appointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحميل الطلبات المسندة.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateStatus = async (item: AppointmentRecord, status: "accepted" | "declined" | "completed") => {
    setBusyId(item.id);
    setError("");
    try {
      await updateSpecialistAppointment(accessToken, item.id, status);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحديث حالة الطلب.");
    } finally {
      setBusyId(null);
    }
  };

  const label = (status: AppointmentRecord["status"]) => {
    const labels: Record<AppointmentRecord["status"], string> = {
      requested: isArabic ? "طلب جديد" : "Requested",
      accepted: isArabic ? "تم القبول" : "Accepted",
      declined: isArabic ? "تم الاعتذار" : "Declined",
      completed: isArabic ? "مكتمل" : "Completed",
      cancelled: isArabic ? "ملغى" : "Cancelled",
    };
    return labels[status];
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#17904B]">RECOVERY DZ · SPECIALIST</p>
          <h1 className="text-2xl font-extrabold text-[#0C2B3C]">{isArabic ? "صندوق طلبات المواعيد" : "Specialist appointment inbox"}</h1>
          <p className="mt-1 text-sm text-[#587079]">{isArabic ? "تعرض هذه الصفحة الطلبات المسندة إلى حسابك فقط." : "This page shows only requests assigned to your account."}</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#DCE8E7] px-4 py-2.5 text-sm font-bold text-[#31515d] disabled:opacity-50">
          <RefreshCw className={"w-4 h-4 " + (loading ? "animate-spin" : "")} />
          {isArabic ? "تحديث" : "Refresh"}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="rounded-2xl bg-white border border-[#DCE8E7] p-8 text-center text-sm text-[#587079]">{isArabic ? "جارٍ تحميل طلباتك..." : "Loading your requests..."}</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#DCE8E7] p-8 text-center">
          <CalendarCheck className="w-10 h-10 mx-auto text-[#17904B]" />
          <p className="mt-3 font-bold text-[#0C2B3C]">{isArabic ? "لا توجد طلبات مسندة إليك حالياً." : "No requests are assigned to you."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {items.map((item) => (
            <article key={item.id} className="rounded-2xl bg-white border border-[#DCE8E7] p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-[#0C2B3C]">{item.centerName}</h2>
                  <p className="text-xs text-[#587079] mt-1">{isArabic ? "الاسم المقدم:" : "Contact alias:"} {item.contactAlias}</p>
                </div>
                <span className="rounded-full bg-[#e9f4ee] px-3 py-1 text-[11px] font-bold text-[#0d6241]">{label(item.status)}</span>
              </div>
              <p className="text-sm text-[#355260]">{isArabic ? "رقم التواصل:" : "Contact number:"} <a href={"tel:" + item.contactPhone} className="font-bold underline">{item.contactPhone}</a></p>
              <p className="text-[10px] font-mono break-all text-[#90a1a7]">#{item.id}</p>
              {item.status === "requested" && (
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => void updateStatus(item, "accepted")} disabled={busyId === item.id} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d6241] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                    <CheckCircle2 className="w-4 h-4" />{isArabic ? "قبول الطلب" : "Accept"}
                  </button>
                  <button type="button" onClick={() => void updateStatus(item, "declined")} disabled={busyId === item.id} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#f9eceb] px-3 py-2.5 text-xs font-bold text-[#9c3434] disabled:opacity-50">
                    <XCircle className="w-4 h-4" />{isArabic ? "اعتذار" : "Decline"}
                  </button>
                </div>
              )}
              {item.status === "accepted" && (
                <button type="button" onClick={() => void updateStatus(item, "completed")} disabled={busyId === item.id} className="w-full rounded-xl bg-[#eef5f5] px-3 py-2.5 text-xs font-bold text-[#31515d] disabled:opacity-50">
                  {isArabic ? "تأكيد إتمام الطلب" : "Mark as completed"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
