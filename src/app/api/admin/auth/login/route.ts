import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { signToken, makeAuthCookieHeader } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "اسم المستخدم وكلمة المرور مطلوبان" },
        { status: 400 }
      );
    }

    const admin = await prisma.admin.findUnique({ where: { username } });

    if (!admin) {
      return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 401 });
    }

    const token = await signToken({
      sub: admin.id,
      role: "admin",
      name: admin.username,
    });

    const res = NextResponse.json({ ok: true, username: admin.username });
    res.headers.set("Set-Cookie", makeAuthCookieHeader(token, "admin"));
    return res;
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
