import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import AdminDatabaseClient from "@/components/admin/AdminDatabaseClient";

export const dynamic = "force-dynamic";

export default async function AdminDatabasePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user as any).role !== "admin") {
    redirect("/admin");
  }

  return <AdminDatabaseClient />;
}
