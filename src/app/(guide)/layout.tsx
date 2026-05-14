import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import GuideNav from "@/components/GuideNav";

export default async function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession("guide");
  if (!session || session.role !== "guide") {
    redirect("/login");
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#f2f5f9]">
      {/* ── Rkeen Header ─────────────────────────────────────── */}
      <header className="sticky top-0 z-20 bg-[#a88734] text-white">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo badge */}
          <div className="bg-white rounded-2xl px-4 py-2 shadow-md flex items-center justify-center">
            <img src="/rkeen.png" alt="Rkeen" className="h-16 w-auto object-contain" />
          </div>
          {/* Guide name */}
          <div className="flex items-center gap-2">
            <span className="text-xs bg-white/15 rounded-full px-3 py-1 font-semibold tracking-wide">
              {session.name}
            </span>
          </div>
        </div>
        {/* Wavy bottom edge — pours page-bg color over the gold header */}
        <svg
          viewBox="0 0 1440 28"
          preserveAspectRatio="none"
          className="rk-header-wave"
          aria-hidden="true"
        >
          <path
            fill="#f2f5f9"
            d="M0,28 C240,4 480,24 720,14 C960,4 1200,22 1440,8 L1440,28 Z"
          />
        </svg>
      </header>

      <main className="flex-1 overflow-y-auto pb-24">{children}</main>

      <GuideNav />
    </div>
  );
}
