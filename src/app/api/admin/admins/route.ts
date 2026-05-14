import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/admin/admins — list all admin accounts (no password hashes)
export async function GET() {
  const session = await getSession("admin");
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const admins = await prisma.admin.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, username: true, createdAt: true },
    });
    return NextResponse.json({ admins });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}

// POST /api/admin/admins — create a new admin account
export async function POST(req: NextRequest) {
  const session = await getSession("admin");
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { username, password } = await req.json();

    const usernameStr = String(username ?? "").trim();
    const passwordStr = String(password ?? "");

    if (!usernameStr) {
      return NextResponse.json({ error: "اسم المستخدم مطلوب" }, { status: 400 });
    }
    if (usernameStr.length < 3) {
      return NextResponse.json(
        { error: "اسم المستخدم يجب أن يكون 3 أحرف على الأقل" },
        { status: 400 }
      );
    }
    if (!passwordStr) {
      return NextResponse.json({ error: "كلمة المرور مطلوبة" }, { status: 400 });
    }
    if (passwordStr.length < 8) {
      return NextResponse.json(
        { error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل" },
        { status: 400 }
      );
    }

    const existing = await prisma.admin.findUnique({ where: { username: usernameStr } });
    if (existing) {
      return NextResponse.json({ error: "اسم المستخدم مستخدم بالفعل" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(passwordStr, 12);
    const admin = await prisma.admin.create({
      data: { username: usernameStr, passwordHash },
    });

    return NextResponse.json({ id: admin.id, username: admin.username }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
