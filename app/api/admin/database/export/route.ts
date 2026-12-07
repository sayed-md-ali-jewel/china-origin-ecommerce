import { NextResponse } from "next/server";
import { requireAdminActor } from "@/lib/adminAuth";
import { createDatabaseBackup } from "@/lib/dbBackupEngine";

export async function POST(req: Request) {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const backupType = body?.backupType || "full";
    const format = body?.format || "json";
    const collections = Array.isArray(body?.collections) ? body.collections : undefined;
    const encrypt = Boolean(body?.encrypt);
    const name = typeof body?.name === "string" ? body.name : undefined;
    const notes = typeof body?.notes === "string" ? body.notes : undefined;

    if (!["full", "selective", "data_only", "schema_only"].includes(backupType)) {
      return NextResponse.json({ error: "Invalid backupType" }, { status: 400 });
    }
    if (!["json", "ndjson", "csv"].includes(format)) {
      return NextResponse.json({ error: "Invalid export format" }, { status: 400 });
    }

    const result = await createDatabaseBackup({
      name,
      backupType,
      format,
      collections,
      encrypt,
      notes,
      actor,
    });

    return NextResponse.json({
      success: true,
      backup: result.backup,
      operationLog: result.operationLog,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Database export failed" },
      { status: 500 }
    );
  }
}
