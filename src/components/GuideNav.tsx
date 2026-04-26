"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  {
    href: "/trip",
    label: "رحلة جديدة",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-6 h-6">
        <rect x="2" y="7" width="20" height="12" rx="3" />
        <path d="M2 11h20M7 19v2M17 19v2M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
        <circle cx="7.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="16.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: "/history",
    label: "السجل",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-6 h-6">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "الإعدادات",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-6 h-6">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
    ),
  },
];

export default function GuideNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#dde4ed] shadow-[0_-4px_20px_rgba(168,135,52,0.10)]">
      <div className="flex">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                "flex-1 flex flex-col items-center py-2.5 gap-0.5 text-xs font-semibold transition-colors",
                active
                  ? "text-[#a88734] border-t-2 border-[#a88734] -mt-px bg-[#fdf5e4]"
                  : "text-[#5e7a8e] hover:text-[#7a5820] hover:bg-[#f2f5f9]",
              ].join(" ")}
            >
              {tab.icon}
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
