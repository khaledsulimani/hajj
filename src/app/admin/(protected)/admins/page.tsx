"use client";

import { useEffect, useState } from "react";

interface AdminUser {
  id: string;
  username: string;
  createdAt: string;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("ar-SA", { dateStyle: "medium" });
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/admins")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (!cancelled && data) setAdmins(data.admins ?? []); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "خطأ غير متوقع");
        return;
      }
      setSuccess(`تم إنشاء حساب "${data.username}" بنجاح`);
      setUsername("");
      setPassword("");
      setConfirmPassword("");
      // Refresh the admin list
      fetch("/api/admin/admins")
        .then((r) => r.ok ? r.json() : null)
        .then((d) => { if (d) setAdmins(d.admins ?? []); })
        .catch(() => {});
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f2f5f9] overflow-x-hidden">
      {/* Page Header */}
      <div className="bg-[#a88734] px-6 py-5">
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6 text-white flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <div>
            <h1 className="text-xl font-bold text-white font-cairo">إدارة المشرفين</h1>
            <p className="text-white/60 text-sm">إضافة وعرض حسابات المشرفين</p>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-6">
        {/* ── Create Admin Form ──────────────────────────────── */}
        <div className="rk-card p-5 max-w-full">
          <h2 className="text-base font-bold text-[#7a5820] mb-4">إضافة مشرف جديد</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">
                اسم المستخدم
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                className="rk-input"
                required
                minLength={3}
                autoComplete="off"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">
                كلمة المرور
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8 أحرف على الأقل"
                className="rk-input"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5e7a8e] mb-1">
                تأكيد كلمة المرور
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="أعد إدخال كلمة المرور"
                className="rk-input"
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-[#a88734] hover:bg-[#7c6020] text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "جارٍ الإنشاء…" : "إنشاء حساب المشرف"}
            </button>
          </form>
        </div>

        {/* ── Admins List ────────────────────────────────────── */}
        <div className="rk-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#dde4ed]">
            <h2 className="text-base font-bold text-[#7a5820]">المشرفون الحاليون</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block w-8 h-8 border-4 border-[#a88734] border-t-transparent rounded-full animate-spin" />
              <p className="mt-3 text-[#5e7a8e] text-sm">جارٍ التحميل…</p>
            </div>
          ) : admins.length === 0 ? (
            <div className="p-10 text-center text-[#5e7a8e]">لا يوجد مشرفون</div>
          ) : (
            <ul className="divide-y divide-[#dde4ed]">
              {admins.map((admin) => (
                <li key={admin.id} className="flex items-center justify-between px-5 py-4 gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1a2b3c] truncate">{admin.username}</p>
                    <p className="text-xs text-[#5e7a8e] mt-0.5">أُنشئ في {fmt(admin.createdAt)}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#fdf5e4] border border-[#a88734]/20 flex items-center justify-center flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#a88734" strokeWidth="1.8" className="w-4 h-4">
                      <path d="M12 3L4 7v5c0 4.4 3.4 8.5 8 9.8C16.6 20.5 20 16.4 20 12V7l-8-4z" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
