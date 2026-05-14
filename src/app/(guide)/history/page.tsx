"use client";

import { useEffect, useState } from "react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

interface TripEntry {
  id: string;
  status: "draft" | "boarding" | "in_transit" | "arrived";
  busNumber: string;
  routeFrom: string;
  routeTo: string;
  guideName: string;
  createdAt: string;
  boardedAt: string | null;
  arrivedAt: string | null;
}

const statusMap: Record<string, { label: string; cls: string }> = {
  draft: { label: "مسودة", cls: "badge-draft" },
  boarding: { label: "صعود", cls: "badge-boarding" },
  in_transit: { label: "في الطريق", cls: "badge-in_transit" },
  arrived: { label: "وصل", cls: "badge-arrived" },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("ar-SA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const [trips, setTrips] = useState<TripEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const isOnline = useOnlineStatus();
  const LIMIT = 20;

  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetch(`/api/trips?page=${page}&limit=${LIMIT}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setTrips(data.trips ?? []);
          setTotal(data.total ?? 0);
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, isOnline]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="p-4 flex flex-col gap-4 max-w-lg mx-auto">
      <div className="flex items-center gap-2 py-1">
        <h1 className="text-lg font-bold text-[#7a5820]">سجل الرحلات</h1>
        {total > 0 && (
          <span className="bg-[#a88734]/10 text-[#7a5820] text-xs font-bold px-2.5 py-0.5 rounded-full">
            {total}
          </span>
        )}
      </div>

      {!isOnline && (
        <div className="bg-[#fff8ec] border border-amber-200 text-amber-800 rounded-xl px-4 py-2.5 text-sm flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0">
            <path d="M1 6s4-4 11-4 11 4 11 4"/><path d="M1 13s4-4 11-4 11 4 11 4"/>
            <circle cx="12" cy="19" r="1" fill="currentColor"/>
          </svg>
          أنت غير متصل — يُعرض السجل عند استعادة الاتصال
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rk-card p-4 animate-pulse flex flex-col gap-2">
              <div className="h-4 w-2/3 bg-[#f2f5f9] rounded" />
              <div className="h-3 w-1/3 bg-[#f2f5f9] rounded" />
            </div>
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
          <div className="w-16 h-16 bg-[#f2f5f9] rounded-full flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="#5e7a8e" strokeWidth="1.5" className="w-8 h-8">
              <rect x="5" y="3" width="14" height="18" rx="2"/>
              <path d="M9 8h6M9 12h6M9 16h4"/>
            </svg>
          </div>
          <p className="text-[#5e7a8e] font-medium">لا توجد رحلات سابقة</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {trips.map((trip) => {
            const s = statusMap[trip.status] ?? { label: trip.status, cls: "" };
            return (
              <li key={trip.id} className="rk-card p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#7a5820] text-sm leading-snug">
                    {trip.routeFrom}
                    <span className="text-[#5e7a8e] mx-1 font-normal">←</span>
                    {trip.routeTo}
                  </span>
                  <span className={s.cls}>{s.label}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-[#5e7a8e]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4">
                    <rect x="2" y="7" width="20" height="12" rx="3"/>
                    <path d="M2 11h20"/>
                  </svg>
                  {trip.busNumber}
                </div>
                <div className="text-xs text-[#9ab0bf]">{formatDate(trip.createdAt)}</div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-1">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border border-[#dde4ed] text-sm font-semibold text-[#7a5820] disabled:opacity-40 hover:bg-[#fdf5e4] transition-colors"
          >
            السابق
          </button>
          <span className="text-sm text-[#5e7a8e] font-medium">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-[#dde4ed] text-sm font-semibold text-[#7a5820] disabled:opacity-40 hover:bg-[#fdf5e4] transition-colors"
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}
