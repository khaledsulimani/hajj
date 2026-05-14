import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

/** Distinct cookie names — one per role, enabling simultaneous sessions in the same browser. */
export const ADMIN_COOKIE_NAME = "admin_session";
export const GUIDE_COOKIE_NAME = "guide_session";

const COOKIE_MAX_AGE = 24 * 60 * 60; // 24 hours

export type JWTPayload = {
  sub: string;
  role: "guide" | "admin";
  name: string;
};

export async function signToken(payload: JWTPayload): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Read the session for a specific role from its dedicated cookie.
 * Pass "admin" or "guide" to read only that role's cookie.
 * Omit the role to try both cookies (admin first) — useful for the root page redirect.
 */
export async function getSession(role?: "admin" | "guide"): Promise<JWTPayload | null> {
  const cookieStore = await cookies();

  if (role === "admin") {
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return token ? verifyToken(token) : null;
  }

  if (role === "guide") {
    const token = cookieStore.get(GUIDE_COOKIE_NAME)?.value;
    return token ? verifyToken(token) : null;
  }

  // No role specified — try both (admin takes priority)
  for (const name of [ADMIN_COOKIE_NAME, GUIDE_COOKIE_NAME]) {
    const token = cookieStore.get(name)?.value;
    if (token) {
      const payload = await verifyToken(token);
      if (payload) return payload;
    }
  }
  return null;
}

export function makeAuthCookieHeader(token: string, role: "admin" | "guide"): string {
  const name = role === "admin" ? ADMIN_COOKIE_NAME : GUIDE_COOKIE_NAME;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}${secure}`;
}

export function makeClearCookieHeader(role: "admin" | "guide"): string {
  const name = role === "admin" ? ADMIN_COOKIE_NAME : GUIDE_COOKIE_NAME;
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
