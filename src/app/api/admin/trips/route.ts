import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/admin/trips — all trips with filters
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const guideId = searchParams.get("guide_id") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const date = searchParams.get("date");
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = 25;

    let dateFilter: { gte: Date; lte: Date } | undefined;
    if (date) {
      const start = new Date(date);
      start.setUTCHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setUTCHours(23, 59, 59, 999);
      dateFilter = { gte: start, lte: end };
    }

    const where = {
      ...(guideId && { guideId }),
      ...(status && { status: status as "draft" | "boarding" | "in_transit" | "arrived" }),
      ...(dateFilter && { createdAt: dateFilter }),
    };

    const [trips, total] = await Promise.all([
      prisma.tripLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          guide: { select: { id: true, fullName: true } },
        },
      }),
      prisma.tripLog.count({ where }),
    ]);

    return NextResponse.json({ trips, total, page, limit });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
