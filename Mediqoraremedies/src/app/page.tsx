import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const s = await getSession();
  if (s?.role === "admin" || s?.role === "staff") redirect("/dashboard");
  if (s?.role === "supplier") redirect("/supplier");
  if (s?.role === "customer") redirect("/customer");
  redirect("/login");
}
