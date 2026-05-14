"use client";

import { useEffect, useState } from "react";

interface Guide {
  id: string;
  fullName: string;
  isActive: boolean;
  _count: { trips: number };
  lastTrip: { createdAt: string } | null;
  createdAt: string;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("ar-SA", { dateStyle: "medium" });
}

export default function GuidesPage() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [addErr, setAddErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pwdGuide, setPwdGuide] = useState<{ id: string; fullName: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [pwdErr, setPwdErr] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);

  async function loadGuides() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/guides");
      if (res.ok) {
        const data = await res.json();
        setGuides(data.guides ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadGuides(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddErr("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/guides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, password }),
      });
      const data = await res.json();
      if (!res.ok) { setAddErr(data.error ?? "خطأ"); return; }
      setShowAdd(false);
      setFullName("");
      setPassword("");
      loadGuides();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/admin/guides/${id}`, { method: "DELETE" });
      loadGuides();
    } finally {
      setDeleteId(null);
    }
  }

  async function handleToggleActive(guide: Guide) {
    // Optimistic update
    setGuides((prev) =>
      prev.map((g) => (g.id === guide.id ? { ...g, isActive: !g.isActive } : g))
    );
    try {
      const res = await fetch(`/api/admin/guides/${guide.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !guide.isActive }),
      });
      if (!res.ok) {
        // Revert on failure
        setGuides((prev) =>
          prev.map((g) => (g.id === guide.id ? { ...g, isActive: guide.isActive } : g))
        );
      }
    } catch {
      // Revert on network error
      setGuides((prev) =>
        prev.map((g) => (g.id === guide.id ? { ...g, isActive: guide.isActive } : g))
      );
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!pwdGuide) return;
    setPwdErr("");
    setPwdSaving(true);
    try {
      const res = await fetch(`/api/admin/guides/${pwdGuide.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setPwdErr(data.error ?? "خطأ"); return; }
      setPwdGuide(null);
      setNewPassword("");
    } finally {
      setPwdSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f2f5f9]">
      {/* Page Header */}
      <div className="bg-[#a88734] px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div>
              <h1 className="text-xl font-bold text-white font-cairo">إدارة المرشدين</h1>
              <p className="text-white/60 text-sm">{guides.length} مرشد مسجّل</p>
            </div>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-white hover:bg-[#fdf5e4] text-[#7a5820] text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            إضافة مرشد
          </button>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-4">
        {/* Add Guide Modal */}
        {showAdd && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="rk-card w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-[#1a2b3c] font-cairo">إضافة مرشد جديد</h2>
                <button onClick={() => setShowAdd(false)} className="text-[#5e7a8e] hover:text-[#1a2b3c]">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1a2b3c] mb-1">الاسم الكامل</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="rk-input"
                    placeholder="أدخل اسم المرشد"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1a2b3c] mb-1">كلمة المرور</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rk-input"
                    placeholder="كلمة مرور (4 أحرف على الأقل)"
                    required
                  />
                </div>
                {addErr && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                    {addErr}
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-[#a88734] hover:bg-[#7c6020] text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
                  >
                    {saving ? "جارٍ الحفظ…" : "حفظ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdd(false)}
                    className="px-5 py-2.5 border border-[#dde4ed] rounded-lg text-[#1a2b3c] hover:bg-[#f2f5f9] font-semibold transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Change Password Modal */}
        {pwdGuide && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="rk-card w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-[#1a2b3c] font-cairo">تغيير كلمة المرور</h2>
                <button onClick={() => { setPwdGuide(null); setNewPassword(""); setPwdErr(""); }} className="text-[#5e7a8e] hover:text-[#1a2b3c]">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-sm text-[#5e7a8e] mb-4">{pwdGuide.fullName}</p>
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1a2b3c] mb-1">كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="rk-input"
                    placeholder="4 أحرف على الأقل"
                    minLength={4}
                    required
                  />
                </div>
                {pwdErr && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                    {pwdErr}
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={pwdSaving}
                    className="flex-1 bg-[#a88734] hover:bg-[#7c6020] text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
                  >
                    {pwdSaving ? "جارٍ الحفظ…" : "حفظ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPwdGuide(null); setNewPassword(""); setPwdErr(""); }}
                    className="px-5 py-2.5 border border-[#dde4ed] rounded-lg text-[#1a2b3c] hover:bg-[#f2f5f9] font-semibold transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirm Modal */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="rk-card w-full max-w-sm p-6 text-center">
              <svg className="w-12 h-12 text-red-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h3 className="text-lg font-bold text-[#1a2b3c] mb-2 font-cairo">تأكيد الحذف</h3>
              <p className="text-[#5e7a8e] text-sm mb-5">هل أنت متأكد من حذف هذا المرشد؟ لا يمكن التراجع.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleDelete(deleteId)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
                >
                  حذف
                </button>
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 border border-[#dde4ed] text-[#1a2b3c] font-semibold py-2.5 rounded-lg hover:bg-[#f2f5f9] transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Guides List */}
        <div className="rk-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block w-8 h-8 border-4 border-[#a88734] border-t-transparent rounded-full animate-spin" />
              <p className="mt-3 text-[#5e7a8e] text-sm">جارٍ التحميل…</p>
            </div>
          ) : guides.length === 0 ? (
            <div className="p-10 text-center">
              <svg className="w-12 h-12 text-[#dde4ed] mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-[#5e7a8e]">لا يوجد مرشدون بعد</p>
            </div>
          ) : (
            <div className="divide-y divide-[#dde4ed]">
              {guides.map((guide) => (
                <div key={guide.id} className="flex items-center justify-between px-5 py-4 hover:bg-[#f8f0e0]/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#a88734]/10 flex items-center justify-center">
                      <svg className="w-5 h-5 text-[#7a5820]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-semibold text-[#1a2b3c]">{guide.fullName}</div>
                      <div className="text-xs text-[#5e7a8e]">
                        {guide._count.trips} رحلة
                        {guide.lastTrip && ` · آخر رحلة ${fmt(guide.lastTrip.createdAt)}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleActive(guide)}
                      title={guide.isActive ? "انقر لتعطيل الحساب" : "انقر لتفعيل الحساب"}
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        guide.isActive
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      }`}
                    >
                      {guide.isActive ? "نشط" : "غير نشط"}
                    </button>
                    <button
                      onClick={() => { setPwdGuide({ id: guide.id, fullName: guide.fullName }); setNewPassword(""); setPwdErr(""); }}
                      className="text-[#7a5820] hover:text-[#a88734] transition-colors"
                      title="تغيير كلمة المرور"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setDeleteId(guide.id)}
                      className="text-red-400 hover:text-red-600 transition-colors"
                      title="حذف"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
