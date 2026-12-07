import { NextResponse } from "next/server";
import { requireAdminActor } from "@/lib/adminAuth";
import { getDatabaseOverview } from "@/lib/dbBackupEngine";
import DatabaseBackup from "@/models/DatabaseBackup";
import DatabaseOperationLog from "@/models/DatabaseOperationLog";
import connectToDatabase from "@/lib/db";

export async function GET() {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const [overview, backups, operations] = await Promise.all([
      getDatabaseOverview(),
      DatabaseBackup.find().sort({ createdAt: -1 }).limit(100).lean(),
      DatabaseOperationLog.find().sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    return NextResponse.json({ overview, backups, operations });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load database overview" },
      { status: 500 }
    );
  }
}
