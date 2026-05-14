"use client";

import { useEffect, useState, useCallback } from "react";
import CameraCapture from "@/components/CameraCapture";
import Button from "@/components/ui/Button";
import { useGPS } from "@/hooks/useGPS";
import { useDraft } from "@/hooks/useDraft";
import { useSyncQueue } from "@/hooks/useSyncQueue";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

type ActiveTrip = {
  id: string;
  busNumber: string;
  routeFrom: string;
  routeTo: string;
  guideName: string;
  driverName: string;
  status: string;
  boardingPhotoHash: string | null;
  boardedAt: string | null;
};

async function uploadPhoto(
  blob: Blob,
  _refId: string,
  _type: "boarding" | "arrival"
): Promise<string> {
  const form = new FormData();
  form.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));

  const res = await fetch("/api/uploads/local", {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("فشل رفع الصورة");
  const data = await res.json();
  if (!data.url) throw new Error("فشل رفع الصورة");
  return data.url as string;
}

export default function TripPage() {
  const [guideId, setGuideId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"boarding" | "arrival" | "done">(
    "boarding"
  );
  const [tripId, setTripId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [resumedTrip, setResumedTrip] = useState<ActiveTrip | null>(null);

  const isOnline = useOnlineStatus();
  const { getLocation } = useGPS();
  const { addToQueue } = useSyncQueue();
  const {
    draft,
    boardingPreview,
    arrivalPreview,
    restored,
    isDuplicatePhoto,
    updateField,
    setBoardingPhoto,
    setArrivalPhoto,
    clearDraft,
  } = useDraft(guideId);

  // ── Initialization: identity + active-trip check ─────────────
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        // 1. Who is the current guide?
        const meRes = await fetch("/api/auth/me");
        if (!meRes.ok || cancelled) return;
        const me = await meRes.json();
        if (!me?.id || cancelled) return;
        setGuideId(me.id);
        updateField("guideId", me.id);

        // 2. Does this guide have an unfinished trip in the DB?
        const activeRes = await fetch("/api/trips/active");
        if (!activeRes.ok || cancelled) return;
        const { trip } = await activeRes.json() as { trip: ActiveTrip | null };

        if (!cancelled && trip) {
          // Source of truth: resume from the DB record
          setTripId(trip.id);
          setResumedTrip(trip);
          setPhase("arrival");
        }
      } catch {
        // Silently ignore — fallback to boarding form
      } finally {
        if (!cancelled) setMounted(true);
      }
    }

    init();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Show restored draft notification
  useEffect(() => {
    if (restored && (draft.busNumber || draft.routeFrom)) {
      if (draft.boardingHash && !draft.arrivalHash && draft.offlineId) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPhase("arrival");
      }
    }
  }, [restored]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBoardingCapture = useCallback(
    async (blob: Blob, hash: string) => {
      const gps = await getLocation();
      setBoardingPhoto(blob, hash, gps?.lat ?? null, gps?.lng ?? null);
    },
    [getLocation, setBoardingPhoto]
  );

  const handleArrivalCapture = useCallback(
    async (blob: Blob, hash: string) => {
      const gps = await getLocation();
      setArrivalPhoto(blob, hash, gps?.lat ?? null, gps?.lng ?? null);
    },
    [getLocation, setArrivalPhoto]
  );

  const handleBoardingSubmit = useCallback(async () => {
    if (!draft.busNumber || !draft.routeFrom || !draft.routeTo || !draft.guideName || !draft.driverName || !draft.boardingBlob || !draft.boardingHash) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      let boardingPhotoUrl: string | undefined;
      if (isOnline) {
        boardingPhotoUrl = await uploadPhoto(draft.boardingBlob, draft.refId, "boarding");
      }

      const payload = {
        offline_ref_id: draft.refId,
        bus_number: draft.busNumber,
        route_from: draft.routeFrom,
        route_to: draft.routeTo,
        guide_name: draft.guideName,
        driver_name: draft.driverName,
        boarding_photo_url: boardingPhotoUrl,
        boarding_photo_hash: draft.boardingHash,
        start_lat: draft.startLat,
        start_lng: draft.startLng,
      };

      if (isOnline) {
        const res = await fetch("/api/trips", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          setTripId(data.id);
          updateField("offlineId", data.id);
        } else {
          throw new Error("فشل تسجيل الصعود");
        }
      } else {
        await addToQueue({ refId: draft.refId, type: "create", payload, attempts: 0, lastAttempt: null });
      }

      setPhase("arrival");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setSubmitting(false);
    }
  }, [draft, isOnline, addToQueue, updateField]);

  const handleArrivalSubmit = useCallback(async () => {
    if (!draft.arrivalBlob || !draft.arrivalHash) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      let arrivalPhotoUrl: string | undefined;
      if (isOnline && draft.arrivalBlob) {
        arrivalPhotoUrl = await uploadPhoto(draft.arrivalBlob, draft.refId, "arrival");
      }

      const id = tripId ?? draft.offlineId;
      const payload = {
        trip_id: id,
        status: "arrived",
        arrival_photo_url: arrivalPhotoUrl,
        arrival_photo_hash: draft.arrivalHash,
        arrival_lat: draft.arrivalLat,
        arrival_lng: draft.arrivalLng,
      };

      if (isOnline && id) {
        const res = await fetch(`/api/trips/${id}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error ?? "فشل تسجيل الوصول");
        }
      } else {
        await addToQueue({ refId: `${draft.refId}_arrival`, type: "update_status", payload, attempts: 0, lastAttempt: null });
      }

      await clearDraft();
      setPhase("done");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setSubmitting(false);
    }
  }, [draft, isOnline, tripId, addToQueue, clearDraft]);

  if (!mounted) {
    return (
      <div className="p-4 flex flex-col gap-4 max-w-lg mx-auto animate-pulse">
        <div className="h-8 w-44 bg-[#dde4ed] rounded-xl" />
        <div className="rk-card p-5 flex flex-col gap-3">
          <div className="h-11 w-full bg-[#f2f5f9] rounded-xl" />
          <div className="h-11 w-full bg-[#f2f5f9] rounded-xl" />
          <div className="h-11 w-full bg-[#f2f5f9] rounded-xl" />
          <div className="h-36 w-full bg-[#f2f5f9] rounded-xl" />
        </div>
        <div className="h-12 w-full bg-[#dde4ed] rounded-xl" />
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5 p-6 text-center">
        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="#1f7a3e" strokeWidth="2.5" className="w-10 h-10">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#7a5820]">اكتملت الرحلة بنجاح</h2>
          <p className="text-[#5e7a8e] text-sm mt-1">تم تسجيل الرحلة في النظام</p>
        </div>
        <Button onClick={() => { setPhase("boarding"); setTripId(null); setResumedTrip(null); }} size="lg">
          رحلة جديدة
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-4 max-w-lg mx-auto">
      {/* ── Banners ──────────────────────────────────────────── */}
      {!isOnline && (
        <div className="bg-[#fff8ec] border border-amber-200 text-amber-800 rounded-xl px-4 py-2.5 text-sm flex items-center gap-2" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0">
            <path d="M1 6s4-4 11-4 11 4 11 4"/><path d="M1 13s4-4 11-4 11 4 11 4"/>
            <circle cx="12" cy="19" r="1" fill="currentColor"/>
          </svg>
          لا يوجد اتصال — سيتم الإرسال تلقائياً عند استعادة الاتصال
        </div>
      )}
      {restored && !resumedTrip && (
        <div className="bg-[#fdf8ee] border border-[#d4aa50] text-[#7a5820] rounded-xl px-4 py-2.5 text-sm flex items-center gap-2" role="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0">
            <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-.48-4.29"/>
          </svg>
          تم استعادة مسودة الرحلة السابقة
        </div>
      )}
      {resumedTrip && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-sm flex items-start gap-2" role="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0 mt-0.5">
            <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-.48-4.29"/>
          </svg>
          <div>
            <div className="font-semibold">استئناف رحلة جارية</div>
            <div className="text-xs mt-0.5 text-emerald-700">
              باص {resumedTrip.busNumber} · من {resumedTrip.routeFrom} إلى {resumedTrip.routeTo}
            </div>
          </div>
        </div>
      )}

      {/* ── Phase header ─────────────────────────────────────── */}
      <div className="flex items-center gap-3 py-1">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
          phase === "boarding" ? "bg-[#a88734] text-white" : "bg-emerald-500 text-white"
        }`}>
          {phase === "boarding" ? "1" : "2"}
        </div>
        <div>
          <h1 className="text-lg font-bold text-[#7a5820]">
            {phase === "boarding" ? "تسجيل الصعود" : "تسجيل الوصول"}
          </h1>
          <p className="text-xs text-[#5e7a8e]">
            {phase === "boarding" ? "أدخل بيانات الرحلة والتقط صورة الصعود" : "التقط صورة الوصول لإنهاء الرحلة"}
          </p>
        </div>
      </div>

      {/* Text inputs (boarding phase only) */}
      {phase === "boarding" && (
        <div className="rk-card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">رقم الباص</label>
            <input
              type="text"
              value={draft.busNumber}
              onChange={(e) => updateField("busNumber", e.target.value)}
              placeholder="مثال: ا ا ا 1 1 1 1"
              required
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
              من <span className="text-[#5e7a8e] font-normal text-xs">(اكتب اسم الفندق إذا وجد)</span>
            </label>
            <input
              type="text"
              value={draft.routeFrom}
              onChange={(e) => updateField("routeFrom", e.target.value)}
              placeholder="مثال: فندق الأنوار — مكة"
              required
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">إلى</label>
            <input
              type="text"
              value={draft.routeTo}
              onChange={(e) => updateField("routeTo", e.target.value)}
              placeholder="مثال: منى"
              required
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">اسم سائق الباص</label>
            <input
              type="text"
              value={draft.driverName}
              onChange={(e) => updateField("driverName", e.target.value)}
              placeholder="الاسم الكامل للسائق"
              required
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">اسم المرشد كامل</label>
            <input
              type="text"
              value={draft.guideName}
              onChange={(e) => updateField("guideName", e.target.value)}
              placeholder="الاسم الكامل"
              required
              className="rk-input"
            />
          </div>

          <CameraCapture
            label="صورة الصعود"
            onCapture={handleBoardingCapture}
            preview={boardingPreview}
          />

          {draft.startLat && (
            <p className="text-xs text-[#5e7a8e] flex items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                <circle cx="12" cy="11" r="3"/><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
              </svg>
              الموقع: {draft.startLat.toFixed(5)}, {draft.startLng?.toFixed(5)}
            </p>
          )}
        </div>
      )}

      {phase === "boarding" && (
        <>
          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm" role="alert">
              {submitError}
            </div>
          )}
          <Button
            onClick={handleBoardingSubmit}
            disabled={!draft.busNumber || !draft.routeFrom || !draft.routeTo || !draft.guideName || !draft.driverName || !draft.boardingHash}
            loading={submitting}
            size="lg"
            fullWidth
          >
            تأكيد الصعود والمتابعة
          </Button>
        </>
      )}

      {/* Arrival phase */}
      {phase === "arrival" && (
        <div className="rk-card p-5 flex flex-col gap-4">
          <CameraCapture
            label="صورة الوصول"
            onCapture={handleArrivalCapture}
            preview={arrivalPreview}
          />

          {draft.arrivalLat && (
            <p className="text-xs text-[#5e7a8e] flex items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                <circle cx="12" cy="11" r="3"/><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
              </svg>
              الموقع: {draft.arrivalLat.toFixed(5)}, {draft.arrivalLng?.toFixed(5)}
            </p>
          )}

          {isDuplicatePhoto && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm" role="alert">
              لا يمكن استخدام نفس صورة الصعود للوصول
            </div>
          )}

          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm" role="alert">
              {submitError}
            </div>
          )}
        </div>
      )}

      {phase === "arrival" && (
        <Button
          onClick={handleArrivalSubmit}
          disabled={!draft.arrivalHash || isDuplicatePhoto}
          loading={submitting}
          size="lg"
          fullWidth
        >
          تأكيد الوصول وإنهاء الرحلة
        </Button>
      )}
    </div>
  );
}
