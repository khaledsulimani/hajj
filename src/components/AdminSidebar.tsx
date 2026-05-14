"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface AdminSidebarProps {
  adminName: string;
}

const navItems = [
  {
    href: "/admin/guides",
    label: "المرشدون",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5 flex-shrink-0">
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21c0-5 3.1-8 7-8" />
        <path d="M16 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
        <path d="M16 19v2M16 13v-2M13 16h-2M19 16h2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/admin/trips",
    label: "الرحلات",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5 flex-shrink-0">
        <rect x="2" y="7" width="20" height="12" rx="3" />
        <path d="M2 11h20M7 19v2M17 19v2M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
        <circle cx="7.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="16.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: "/admin/admins",
    label: "المشرفون",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5 flex-shrink-0">
        <path d="M12 3L4 7v5c0 4.4 3.4 8.5 8 9.8C16.6 20.5 20 16.4 20 12V7l-8-4z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
  },
];

export default function AdminSidebar({ adminName }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  /** Shared nav content rendered inside both the desktop aside and the mobile drawer */
  const sidebarInner = (
    <>
      {/* ── Logo & brand ──────────────────────────────────────── */}
      <div className="px-5 pt-6 pb-4 border-b border-white/10">
        <div className="bg-white rounded-2xl px-4 py-3 shadow-md flex items-center justify-center">
          <img src="/rkeen.png" alt="Rkeen" className="h-16 w-auto object-contain" />
        </div>
        <div className="mt-3 text-xs text-white/60 text-center font-medium truncate">
          {adminName}
        </div>
      </div>

      {/* ── Navigation ────────────────────────────────────────── */}
      <nav className="flex-1 py-5 flex flex-col gap-1 px-3">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={[
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150",
                active
                  ? "bg-white/20 text-white border-r-4 border-white"
                  : "text-white/75 hover:bg-white/10 hover:text-white border-r-4 border-transparent",
              ].join(" ")}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* ── Logout ────────────────────────────────────────────── */}
      <div className="px-3 pb-6 border-t border-white/10 pt-4">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-white/60 hover:bg-white/10 hover:text-white transition-all duration-150"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          تسجيل الخروج
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* ── Desktop sidebar — hidden on mobile ─────────────────── */}
      <aside className="hidden md:flex w-60 flex-shrink-0 bg-[#a88734] text-white flex-col min-h-screen sticky top-0 shadow-xl">
        {sidebarInner}
      </aside>

      {/* ── Mobile: hamburger button (fixed, physical-left = logical-end in RTL) ── */}
      <button
        className="fixed top-3 left-3 z-50 md:hidden bg-[#a88734] text-white p-2.5 rounded-xl shadow-lg"
        onClick={() => setMobileOpen(true)}
        aria-label="فتح القائمة"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* ── Mobile: backdrop overlay ───────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile: drawer panel (slides in from the right — RTL start side) ── */}
      <aside
        className={[
          "fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] bg-[#a88734] text-white flex flex-col shadow-2xl",
          "transition-transform duration-300 ease-in-out md:hidden",
          mobileOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Close button row */}
        <div className="flex items-center justify-start px-4 pt-4 pb-1">
          <button
            onClick={() => setMobileOpen(false)}
            className="bg-white/15 hover:bg-white/25 text-white p-2 rounded-lg transition-colors"
            aria-label="إغلاق القائمة"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        {sidebarInner}
      </aside>
    </>
  );
}
