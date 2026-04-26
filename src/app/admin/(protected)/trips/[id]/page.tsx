import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import TripDetailClient from "./TripDetailClient";

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trip = await prisma.tripLog.findUnique({
    where: { id },
    include: {
      guide: { select: { fullName: true } },
    },
  });

  if (!trip) notFound();

  return (
    <TripDetailClient
      trip={{
        id: trip.id,
        status: trip.status,
        offlineRefId: trip.offlineRefId,
        busNumber: trip.busNumber,
        routeFrom: trip.routeFrom,
        routeTo: trip.routeTo,
        guideName: trip.guideName,
        driverName: trip.driverName,
        createdAt: trip.createdAt.toISOString(),
        boardedAt: trip.boardedAt?.toISOString() ?? null,
        arrivedAt: trip.arrivedAt?.toISOString() ?? null,
        boardingPhotoUrl: trip.boardingPhotoUrl ?? null,
        arrivalPhotoUrl: trip.arrivalPhotoUrl ?? null,
        startLat: trip.startLat ? Number(trip.startLat) : null,
        startLng: trip.startLng ? Number(trip.startLng) : null,
        arrivalLat: trip.arrivalLat ? Number(trip.arrivalLat) : null,
        arrivalLng: trip.arrivalLng ? Number(trip.arrivalLng) : null,
        guide: trip.guide,
      }}
    />
  );
}

