import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { Dashboard } from "@/components/Dashboard";

export default async function HomePage() {
  const sessionId = await requireSession();
  if (!sessionId) redirect("/login");
  return <Dashboard />;
}
