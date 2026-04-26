/*
  Warnings:

  - You are about to drop the column `bus_id` on the `trip_logs` table. All the data in the column will be lost.
  - You are about to drop the column `route_id` on the `trip_logs` table. All the data in the column will be lost.
  - You are about to drop the `buses` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `routes` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `bus_number` to the `trip_logs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `guide_name` to the `trip_logs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `route_from` to the `trip_logs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `route_to` to the `trip_logs` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "trip_logs" DROP CONSTRAINT "trip_logs_bus_id_fkey";

-- DropForeignKey
ALTER TABLE "trip_logs" DROP CONSTRAINT "trip_logs_route_id_fkey";

-- AlterTable
ALTER TABLE "trip_logs" DROP COLUMN "bus_id",
DROP COLUMN "route_id",
ADD COLUMN     "bus_number" TEXT NOT NULL,
ADD COLUMN     "guide_name" TEXT NOT NULL,
ADD COLUMN     "route_from" TEXT NOT NULL,
ADD COLUMN     "route_to" TEXT NOT NULL;

-- DropTable
DROP TABLE "buses";

-- DropTable
DROP TABLE "routes";
