import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/trips/active — returns the guide's most recent unfinished trip, or null
export async function GET() {
  const session = await getSession("guide");
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const trip = await prisma.tripLog.findFirst({
    where: {
      guideId: session.sub,
      status: { notIn: ["arrived"] },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      busNumber: true,
      routeFrom: true,
      routeTo: true,
      guideName: true,
      driverName: true,
      status: true,
      boardingPhotoHash: true,
      boardedAt: true,
    },
  });

  return NextResponse.json({ trip: trip ?? null });
}
