import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function GuidePage() {
  const session = await getSession();
  if (!session || session.role !== "guide") {
    redirect("/login");
  }
  redirect("/trip");
}
