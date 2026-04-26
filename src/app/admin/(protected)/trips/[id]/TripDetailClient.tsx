"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import TripPhotosGallery from "@/components/TripPhotosGallery";

const TripMap = dynamic(() => import("@/components/TripMap"), { ssr: false });

interface TripData {
  id: string;
  status: string;
  offlineRefId: string;
  busNumber: string;
  routeFrom: string;
  routeTo: string;
  guideName: string;
  driverName: string;
  createdAt: string;
  boardedAt: string | null;
  arrivedAt: string | null;
  boardingPhotoUrl: string | null;
  arrivalPhotoUrl: string | null;
  startLat: number | null;
  startLng: number | null;
  arrivalLat: number | null;
  arrivalLng: number | null;
  guide: { fullName: string };
}

const statusMap: Record<string, { label: string; cls: string }> = {
  draft: { label: "مسودة", cls: "badge-draft" },
  boarding: { label: "صعود", cls: "badge-boarding" },
  in_transit: { label: "في الطريق", cls: "badge-in_transit" },
  arrived: { label: "وصل", cls: "badge-arrived" },
};

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="text-xs font-semibold text-[#5e7a8e] uppercase tracking-wide">{label}</div>
      <div className="font-semibold text-[#1a2b3c] text-sm">{value}</div>
    </div>
  );
}

export default function TripDetailClient({ trip }: { trip: TripData }) {
  const s = statusMap[trip.status] ?? { label: trip.status, cls: "" };
  const hasGPS = trip.startLat != null && trip.startLng != null;

  return (
    <div className="p-6 max-w-3xl mx-auto flex flex-col gap-5">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/trips"
          className="flex items-center gap-1 text-sm font-semibold text-[#7a5820] hover:text-[#a88734] transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          رجوع
        </Link>
        <h1 className="text-xl font-bold text-[#7a5820] flex-1">تفاصيل الرحلة</h1>
        <span className={s.cls}>{s.label}</span>
      </div>

      {/* ── Info grid ─────────────────────────────────────── */}
      <div className="rk-card p-5 grid grid-cols-2 gap-x-6 gap-y-4">
        <InfoField label="اسم سائق الباص" value={trip.driverName} />
        <InfoField label="اسم المرشد" value={trip.guideName} />
        <InfoField label="رقم الباص" value={trip.busNumber} />
        <InfoField label="من" value={trip.routeFrom} />
        <InfoField label="إلى" value={trip.routeTo} />
        <InfoField label="حساب المرشد" value={trip.guide.fullName} />
        <InfoField label="رقم مرجعي" value={
          <span className="font-mono text-xs text-[#5e7a8e] break-all">{trip.offlineRefId}</span>
        } />
        <InfoField label="وقت الإنشاء" value={fmt(trip.createdAt)} />
        <InfoField label="وقت الصعود" value={fmt(trip.boardedAt)} />
        <InfoField label="وقت الوصول" value={fmt(trip.arrivedAt)} />
      </div>

      {/* ── Photos ────────────────────────────────────────── */}
      <TripPhotosGallery
        photos={[
          { url: trip.boardingPhotoUrl, label: "صورة الصعود", lat: trip.startLat, lng: trip.startLng },
          { url: trip.arrivalPhotoUrl, label: "صورة الوصول", lat: trip.arrivalLat, lng: trip.arrivalLng },
        ]}
      />

      {/* ── Map ───────────────────────────────────────────── */}
      {hasGPS && (
        <div className="rk-card overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#dde4ed] bg-[#f2f5f9]">
            <span className="text-sm font-bold text-[#7a5820]">الموقع الجغرافي</span>
          </div>
          <div className="p-3 flex flex-col gap-3">
            <TripMap
              startLat={trip.startLat!}
              startLng={trip.startLng!}
              arrivalLat={trip.arrivalLat}
              arrivalLng={trip.arrivalLng}
            />
            <div className="flex gap-4 text-xs text-[#5e7a8e]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#a88734] flex-shrink-0" />
                نقطة الصعود
              </span>
              {trip.arrivalLat && (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#1f7a3e] flex-shrink-0" />
                  نقطة الوصول
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}