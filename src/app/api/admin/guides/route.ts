import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/admin/guides — list all guides with trip count
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const guides = await prisma.guide.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { trips: true } },
        trips: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });

    const result = guides.map((g) => ({
      id: g.id,
      fullName: g.fullName,
      isActive: g.isActive,
      _count: { trips: g._count.trips },
      lastTrip: g.trips[0] ?? null,
      createdAt: g.createdAt,
    }));

    return NextResponse.json({ guides: result });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}

// POST /api/admin/guides — create a new guide
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { full_name, password } = await req.json();

    if (!full_name || !password) {
      return NextResponse.json(
        { error: "الاسم الكامل وكلمة المرور مطلوبان" },
        { status: 400 }
      );
    }

    const passwordStr = String(password);
    if (passwordStr.length < 4) {
      return NextResponse.json(
        { error: "كلمة المرور يجب أن تكون 4 أحرف على الأقل" },
        { status: 400 }
      );
    }

    const pinHash = await bcrypt.hash(passwordStr, 12);

    const guide = await prisma.guide.create({
      data: {
        fullName: full_name,
        pinHash,
        isActive: false, // Must be explicitly approved
      },
    });

    return NextResponse.json(
      { id: guide.id, fullName: guide.fullName, isActive: guide.isActive },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
