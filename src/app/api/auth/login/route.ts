import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { signToken, makeAuthCookieHeader } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { full_name, pin } = await req.json();

    if (!full_name || !pin) {
      return NextResponse.json(
        { error: "الاسم الكامل وكلمة المرور مطلوبان" },
        { status: 400 }
      );
    }

    const guide = await prisma.guide.findFirst({
      where: { fullName: full_name },
    });

    if (!guide) {
      return NextResponse.json(
        { error: "بيانات غير صحيحة" },
        { status: 401 }
      );
    }

    if (!guide.isActive) {
      return NextResponse.json(
        { error: "الحساب غير مفعّل. تواصل مع المشرف" },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(String(pin), guide.pinHash);
    if (!valid) {
      return NextResponse.json(
        { error: "بيانات غير صحيحة" },
        { status: 401 }
      );
    }

    const token = await signToken({
      sub: guide.id,
      role: "guide",
      name: guide.fullName,
    });

    const res = NextResponse.json({ ok: true, name: guide.fullName });
    res.headers.set("Set-Cookie", makeAuthCookieHeader(token, "guide"));
    return res;
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
