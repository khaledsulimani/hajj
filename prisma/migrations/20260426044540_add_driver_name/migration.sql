/*
  Warnings:

  - Added the required column `driver_name` to the `trip_logs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "trip_logs" ADD COLUMN     "driver_name" TEXT NOT NULL;
