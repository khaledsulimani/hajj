"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function GuideLoginPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, pin: password }),
      });

      if (res.ok) {
        router.replace("/trip");
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data?.error ?? "بيانات الدخول غير صحيحة");
      }
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f5f9]">
      {/* ── Top header band ────────────────────────────────── */}
      <div className="bg-[#a88734] pb-8 pt-10 px-4 flex flex-col items-center">
        <div className="bg-white rounded-2xl px-6 py-4 shadow-lg mb-4">
          <img src="/rkeen.png" alt="Rkeen" className="h-16 w-auto object-contain" />
        </div>
        <h2 className="text-white text-lg font-bold mt-2 tracking-wide">بوابة المرشد</h2>
        <p className="text-white/60 text-sm mt-1">نظام نقل الحجاج</p>
        {/* Wave into content */}
        <svg viewBox="0 0 1440 32" preserveAspectRatio="none"
          className="w-full mt-6 -mb-1" style={{height: '28px', display:'block'}} aria-hidden="true">
          <path fill="#f2f5f9" d="M0,28 C240,4 480,24 720,14 C960,4 1200,22 1440,8 L1440,28 Z"/>
        </svg>
      </div>

      {/* ── Login card ──────────────────────────────────────── */}
      <div className="flex-1 flex items-start justify-center px-4 pt-6">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-lg border border-[#dde4ed] p-7 flex flex-col gap-5">
          <h1 className="text-xl font-bold text-[#7a5820] text-center">تسجيل الدخول</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
                الاسم الكامل
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="أدخل اسمك الكامل"
                required
                autoComplete="name"
                className="rk-input"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1a2b3c] mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^A-Za-z0-9]/g, "");
                  setPassword(val);
                }}
                placeholder="حروف إنجليزية وأرقام فقط"
                required
                autoComplete="current-password"
                className="rk-input"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" loading={loading} fullWidth className="mt-1">
              تسجيل الدخول
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
