"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function ProfilePage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("كلمة المرور الجديدة وتأكيدها غير متطابقين");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "حدث خطأ غير متوقع");
        return;
      }

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6 flex flex-col gap-4">
      <h1 className="text-lg font-bold text-[#7a5820] py-1">الإعدادات</h1>

      {/* ── Change password card ─────────────────────────── */}
      <div className="rk-card p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 bg-[#a88734]/10 rounded-lg flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="#a88734" strokeWidth="2" className="w-4 h-4">
              <rect x="3" y="11" width="18" height="11" rx="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h2 className="text-sm font-bold text-[#7a5820]">تغيير كلمة المرور</h2>
        </div>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm flex items-center gap-2" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 flex-shrink-0">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            تم تغيير كلمة المرور بنجاح
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
              كلمة المرور الحالية
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
              كلمة المرور الجديدة
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={4}
              autoComplete="new-password"
              className="rk-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
              تأكيد كلمة المرور
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={4}
              autoComplete="new-password"
              className="rk-input"
            />
          </div>

          <Button type="submit" loading={loading} size="lg" fullWidth>
            حفظ كلمة المرور
          </Button>
        </form>
      </div>

      {/* ── Logout card ────────────────────────────────────── */}
      <div className="rk-card p-5">
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          loading={loggingOut}
          onClick={handleLogout}
          className="border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300"
        >
          تسجيل الخروج
        </Button>
      </div>
    </div>
  );
}