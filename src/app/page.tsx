import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function RootPage() {
  const session = await getSession(); // try both — determines correct portal for root redirect
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/admin/trips");
  redirect("/trip");
}
