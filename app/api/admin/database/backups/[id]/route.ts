import { NextResponse } from "next/server";
import { requireAdminActor } from "@/lib/adminAuth";
import connectToDatabase from "@/lib/db";
import DatabaseBackup from "@/models/DatabaseBackup";
import AuditLog from "@/models/AuditLog";
import {
  deleteBackupSafe,
  executeDatabaseImport,
  readBackupFileSafe,
  verifyBackupIntegrity,
} from "@/lib/dbBackupEngine";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const backup = await DatabaseBackup.findById(params.id).lean();
    if (!backup) {
      return NextResponse.json({ error: "Backup not found" }, { status: 404 });
    }

    const content = await readBackupFileSafe(backup.filename);
    const contentType =
      backup.format === "csv"
        ? "text/csv; charset=utf-8"
        : backup.format === "ndjson"
        ? "application/x-ndjson; charset=utf-8"
        : "application/json; charset=utf-8";

    await AuditLog.create({
      action: "DB_BACKUP_DOWNLOAD",
      module: "system",
      entityId: String(backup._id),
      summary: `Downloaded backup ${backup.filename}`,
      actorId: actor.id || undefined,
      actorName: actor.name,
      actorRole: actor.role,
    });

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${backup.filename}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to download backup" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "verify") {
      const result = await verifyBackupIntegrity(params.id, actor);
      return NextResponse.json(result);
    }

    if (action === "restore") {
      const backup = await DatabaseBackup.findById(params.id).lean();
      if (!backup) {
        return NextResponse.json({ error: "Backup not found" }, { status: 404 });
      }
      if (backup.format === "csv" || backup.backupType === "schema_only") {
        return NextResponse.json(
          { error: "Only full/selective/data backups in JSON or NDJSON format can be restored" },
          { status: 400 }
        );
      }

      const rawText = await readBackupFileSafe(backup.filename);
      const mode = body?.mode || "full";
      const result = await executeDatabaseImport(rawText, {
        mode,
        selectedCollections: Array.isArray(body?.selectedCollections)
          ? body.selectedCollections
          : undefined,
        conflictStrategy: body?.conflictStrategy || "skip",
        confirmDestructive: Boolean(body?.confirmDestructive),
        validateForeignKeys: body?.validateForeignKeys !== false,
        filename: backup.filename,
        actor,
      });

      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Backup operation failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    await deleteBackupSafe(params.id, actor);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete backup" },
      { status: 500 }
    );
  }
}
