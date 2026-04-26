import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "guide") {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const { current_password, new_password, confirm_password } =
      await req.json();

    if (!current_password || !new_password || !confirm_password) {
      return NextResponse.json(
        { error: "جميع الحقول مطلوبة" },
        { status: 400 }
      );
    }

    if (new_password !== confirm_password) {
      return NextResponse.json(
        { error: "كلمة المرور الجديدة وتأكيدها غير متطابقين" },
        { status: 400 }
      );
    }

    if (String(new_password).length < 4) {
      return NextResponse.json(
        { error: "كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل" },
        { status: 400 }
      );
    }

    const guide = await prisma.guide.findUnique({
      where: { id: session.sub },
      select: { id: true, pinHash: true },
    });

    if (!guide) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }

    const valid = await bcrypt.compare(String(current_password), guide.pinHash);
    if (!valid) {
      return NextResponse.json(
        { error: "كلمة المرور الحالية غير صحيحة" },
        { status: 401 }
      );
    }

    const newHash = await bcrypt.hash(String(new_password), 12);

    await prisma.guide.update({
      where: { id: guide.id },
      data: { pinHash: newHash },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
