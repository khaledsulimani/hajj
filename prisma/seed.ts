import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  // ── 1. WIPE ALL DATA (child tables first to respect FK constraints) ──────
  console.log("🗑️  Wiping all data...");
  const deletedTrips = await prisma.tripLog.deleteMany();
  console.log(`   Deleted ${deletedTrips.count} trip log(s)`);
  const deletedGuides = await prisma.guide.deleteMany();
  console.log(`   Deleted ${deletedGuides.count} guide(s)`);
  const deletedAdmins = await prisma.admin.deleteMany();
  console.log(`   Deleted ${deletedAdmins.count} admin(s)`);

  // ── 2. SEED ADMINS ────────────────────────────────────────────────────────
  console.log("\n🌱 Seeding admins...");

  const admins: { username: string; password: string }[] = [
    { username: "Khaledsul",   password: "Khaled54321" },
    { username: "alaa nakhal", password: "alaa54321"   },
  ];

  for (const { username, password } of admins) {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.admin.create({ data: { username, passwordHash } });
    console.log(`   ✅ Admin created: "${username}"`);
  }

  console.log("\n🎉 Database is ready for production!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
