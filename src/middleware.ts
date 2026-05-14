import { NextRequest, NextResponse } from "next/server";
import { verifyToken, ADMIN_COOKIE_NAME, GUIDE_COOKIE_NAME } from "@/lib/auth";

// Exact public paths — never require auth
const PUBLIC_PATHS = new Set([
  "/login",
  "/admin/login",
  "/api/auth/login",
  "/api/admin/auth/login",
]);

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  // Allow any sub-path under the public API endpoints
  if (pathname.startsWith("/api/auth/login/")) return true;
  if (pathname.startsWith("/api/admin/auth/login/")) return true;
  return false;
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");
}

function isApiPath(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Next.js internals and static assets — always pass through
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/uploads") ||
    pathname.startsWith("/workbox-") ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js" ||
    pathname === "/favicon.ico" ||
    pathname === "/rkeen.png" ||
    /\.(?:png|svg|jpg|jpeg|webp|ico|woff2?|ttf|otf)$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Explicitly public paths — no auth required
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const guideToken = req.cookies.get(GUIDE_COOKIE_NAME)?.value;

  // ── Admin paths ──────────────────────────────────────────────
  if (isAdminPath(pathname)) {
    const payload = adminToken ? await verifyToken(adminToken) : null;
    if (!payload) {
      return isApiPath(pathname)
        ? NextResponse.json({ error: "غير مصرح" }, { status: 401 })
        : NextResponse.redirect(new URL("/admin/login", req.url));
    }
    if (payload.role !== "admin") {
      return isApiPath(pathname)
        ? NextResponse.json({ error: "غير مصرح" }, { status: 403 })
        : NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  }

  // ── Guide paths (everything else non-public) ─────────────────
  const payload = guideToken ? await verifyToken(guideToken) : null;
  if (!payload || payload.role !== "guide") {
    return isApiPath(pathname)
      ? NextResponse.json({ error: "غير مصرح" }, { status: 401 })
      : NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\.ico|icons|manifest\.json|sw\.js|workbox-|uploads/|.*\.png$|.*\.svg$|.*\.jpg$|.*\.jpeg$|.*\.webp$|.*\.ico$).*)",
  ],
};
