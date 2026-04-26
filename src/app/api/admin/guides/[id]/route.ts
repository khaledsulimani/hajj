import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

// PATCH /api/admin/guides/:id — approve, deactivate, or reset password
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const { is_active, password } = body;

    const updateData: Record<string, unknown> = {};

    if (typeof is_active === "boolean") {
      updateData.isActive = is_active;
    }

    if (password !== undefined) {
      const passwordStr = String(password);
      if (passwordStr.length < 4) {
        return NextResponse.json(
          { error: "كلمة المرور يجب أن تكون 4 أحرف على الأقل" },
          { status: 400 }
        );
      }
      updateData.pinHash = await bcrypt.hash(passwordStr, 12);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "لا توجد بيانات للتحديث" }, { status: 400 });
    }

    const guide = await prisma.guide.update({
      where: { id },
      data: updateData,
      select: { id: true, fullName: true, isActive: true },
    });

    return NextResponse.json(guide);
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}

// DELETE /api/admin/guides/:id — hard delete (trips first, then guide)
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  try {
    await prisma.$transaction([
      prisma.tripLog.deleteMany({ where: { guideId: id } }),
      prisma.guide.delete({ where: { id } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
