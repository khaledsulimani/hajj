import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// POST /api/trips — create a new trip (idempotent via offline_ref_id)
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "guide") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      offline_ref_id,
      bus_number,
      route_from,
      route_to,
      guide_name,
      driver_name,
      boarding_photo_url,
      boarding_photo_hash,
      start_lat,
      start_lng,
    } = body;

    if (!offline_ref_id || !bus_number || !route_from || !route_to || !guide_name || !driver_name) {
      return NextResponse.json(
        { error: "بيانات الرحلة غير مكتملة" },
        { status: 400 }
      );
    }

    // Idempotency: return existing record if already created
    const existing = await prisma.tripLog.findUnique({
      where: { offlineRefId: offline_ref_id },
    });
    if (existing) {
      return NextResponse.json(existing, { status: 200 });
    }

    const trip = await prisma.tripLog.create({
      data: {
        guideId: session.sub,
        busNumber: bus_number,
        routeFrom: route_from,
        routeTo: route_to,
        guideName: guide_name,
        driverName: driver_name,
        status: "boarding",
        boardingPhotoUrl: boarding_photo_url ?? null,
        boardingPhotoHash: boarding_photo_hash ?? null,
        startLat: start_lat ?? null,
        startLng: start_lng ?? null,
        offlineRefId: offline_ref_id,
        boardedAt: new Date(),
      },
    });

    return NextResponse.json(trip, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}

// GET /api/trips — guide's own trip history
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "guide") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = 20;

    const [trips, total] = await Promise.all([
      prisma.tripLog.findMany({
        where: { guideId: session.sub },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.tripLog.count({ where: { guideId: session.sub } }),
    ]);

    return NextResponse.json({ trips, total, page, limit });
  } catch {
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}
