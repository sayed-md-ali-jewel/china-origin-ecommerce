import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import type { BackupActor } from "@/lib/dbBackupEngine";

export async function requireAdminActor(): Promise<BackupActor | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || user.role !== "admin") {
    return null;
  }
  return {
    id: user.id || user._id || undefined,
    name: user.name || "Admin",
    role: user.role,
  };
}
