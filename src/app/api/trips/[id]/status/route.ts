import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// PATCH /api/trips/:id/status — update trip status with arrival photo + GPS
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "guide") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const {
      status,
      arrival_photo_url,
      arrival_photo_hash,
      arrival_lat,
      arrival_lng,
    } = body;

    const trip = await prisma.tripLog.findUnique({ where: { id } });

    if (!trip) {
      return NextResponse.json({ error: "الرحلة غير موجودة" }, { status: 404 });
    }

    if (trip.guideId !== session.sub) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    // Anti-fraud: reject if arrival hash matches boarding hash
    if (
      arrival_photo_hash &&
      trip.boardingPhotoHash &&
      arrival_photo_hash === trip.boardingPhotoHash
    ) {
      return NextResponse.json(
        { error: "لا يمكن استخدام نفس صورة الصعود للوصول" },
        { status: 422 }
      );
    }

    const updated = await prisma.tripLog.update({
      where: { id },
      data: {
        status: status ?? "arrived",
        arrivalPhotoUrl: arrival_photo_url ?? null,
        arrivalPhotoHash: arrival_photo_hash ?? null,
        arrivalLat: arrival_lat ?? null,
        arrivalLng: arrival_lng ?? null,
        arrivedAt: status === "arrived" ? new Date() : undefined,
      },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
