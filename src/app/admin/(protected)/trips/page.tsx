"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface TripRow {
  id: string;
  status: string;
  busNumber: string;
  routeFrom: string;
  routeTo: string;
  createdAt: string;
  guide: { id: string; fullName: string };
}

interface GuideOption {
  id: string;
  fullName: string;
}

const statusMap: Record<string, { label: string; cls: string }> = {
  draft: { label: "مسودة", cls: "badge-draft" },
  boarding: { label: "صعود", cls: "badge-boarding" },
  in_transit: { label: "في الطريق", cls: "badge-in_transit" },
  arrived: { label: "وصل", cls: "badge-arrived" },
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("ar-SA", { dateStyle: "short", timeStyle: "short" });
}

export default function TripsPage() {
  const router = useRouter();
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [guideFilter, setGuideFilter] = useState("");
  const [guides, setGuides] = useState<GuideOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/guides")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d?.guides) setGuides(d.guides); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page) });
    if (statusFilter) params.set("status", statusFilter);
    if (filterDate) params.set("date", filterDate);
    if (guideFilter) params.set("guide_id", guideFilter);
    fetch(`/api/admin/trips?${params}`)
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          router.replace("/admin/login");
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!cancelled) {
          setTrips(data?.trips ?? []);
          setTotal(data?.total ?? 0);
          setLoading(false);
        }
      })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, statusFilter, filterDate, guideFilter]);

  const totalPages = Math.ceil(total / 25);

  return (
    <div className="min-h-screen bg-[#f2f5f9] overflow-x-hidden">
      {/* Page Header */}
      <div className="bg-[#a88734] px-6 py-5">
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <div>
            <h1 className="text-xl font-bold text-white font-cairo">سجل الرحلات</h1>
            <p className="text-white/60 text-sm">إجمالي {total} رحلة</p>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-4">
        {/* Filters */}
        <div className="rk-card p-4 max-w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">الحالة</label>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="rk-input max-w-full"
              >
                <option value="">الكل</option>
                <option value="draft">مسودة</option>
                <option value="boarding">صعود</option>
                <option value="in_transit">في الطريق</option>
                <option value="arrived">وصل</option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">المرشد</label>
              <select
                value={guideFilter}
                onChange={(e) => { setGuideFilter(e.target.value); setPage(1); }}
                className="rk-input max-w-full"
              >
                <option value="">جميع المرشدين</option>
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>{g.fullName}</option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">التاريخ</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => { setFilterDate(e.target.value); setPage(1); }}
                className="rk-input max-w-full"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rk-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block w-8 h-8 border-4 border-[#a88734] border-t-transparent rounded-full animate-spin" />
              <p className="mt-3 text-[#5e7a8e] text-sm">جارٍ التحميل…</p>
            </div>
          ) : trips.length === 0 ? (
            <div className="p-10 text-center">
              <svg className="w-12 h-12 text-[#dde4ed] mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-[#5e7a8e]">لا توجد رحلات</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#f2f5f9] border-b border-[#dde4ed]">
                    <th className="text-right px-4 py-3 text-xs font-bold text-[#5e7a8e] uppercase tracking-wide">رقم الحافلة</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-[#5e7a8e] uppercase tracking-wide">المسار</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-[#5e7a8e] uppercase tracking-wide">المرشد</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-[#5e7a8e] uppercase tracking-wide">الحالة</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-[#5e7a8e] uppercase tracking-wide">التاريخ</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde4ed]">
                  {trips.map((trip) => {
                    const s = statusMap[trip.status] ?? { label: trip.status, cls: "badge-draft" };
                    return (
                      <tr key={trip.id} className="hover:bg-[#f8f0e0]/30 transition-colors">
                        <td className="px-4 py-3 font-semibold text-[#1a2b3c]">{trip.busNumber}</td>
                        <td className="px-4 py-3 text-[#1a2b3c]">
                          <span className="text-[#5e7a8e]">{trip.routeFrom}</span>
                          <span className="mx-1 text-[#dde4ed]">→</span>
                          <span>{trip.routeTo}</span>
                        </td>
                        <td className="px-4 py-3 text-[#1a2b3c]">{trip.guide?.fullName ?? "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`${s.cls} inline-flex items-center`}>{s.label}</span>
                        </td>
                        <td className="px-4 py-3 text-[#5e7a8e] text-xs">{fmt(trip.createdAt)}</td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/trips/${trip.id}`}
                            className="text-[#7a5820] hover:text-[#a88734] font-semibold text-xs transition-colors"
                          >
                            عرض ←
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-[#dde4ed] bg-white text-[#7a5820] disabled:opacity-40 hover:bg-[#fdf5e4] transition-colors"
            >
              السابق
            </button>
            <span className="text-sm text-[#5e7a8e]">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-[#dde4ed] bg-white text-[#7a5820] disabled:opacity-40 hover:bg-[#fdf5e4] transition-colors"
            >
              التالي
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
