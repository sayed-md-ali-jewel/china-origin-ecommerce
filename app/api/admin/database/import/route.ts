import { NextResponse } from "next/server";
import { requireAdminActor } from "@/lib/adminAuth";
import {
  executeDatabaseImport,
  inspectBackupContent,
} from "@/lib/dbBackupEngine";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
const ALLOWED_EXTENSIONS = [".json", ".ndjson"];

function validateUploadFilename(name: string) {
  const lower = name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    throw new Error("Unsupported file format. Only .json and .ndjson database backups are allowed.");
  }
}

export async function POST(req: Request) {
  const actor = await requireAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let action = "inspect";
    let filename = "uploaded-backup.json";
    let rawText = "";
    let mode: "full" | "merge" | "selective" | "data_only" = "merge";
    let selectedCollections: string[] | undefined;
    let conflictStrategy: "skip" | "overwrite" = "skip";
    let confirmDestructive = false;
    let validateForeignKeys = true;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Backup file is required" }, { status: 400 });
      }
      filename = file.name || filename;
      validateUploadFilename(filename);

      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Backup file exceeds 50MB upload limit" },
          { status: 400 }
        );
      }

      rawText = await file.text();
      action = String(formData.get("action") || "inspect");
      mode = (String(formData.get("mode") || "merge") as any);
      conflictStrategy = (String(formData.get("conflictStrategy") || "skip") as any);
      confirmDestructive = String(formData.get("confirmDestructive")) === "true";
      validateForeignKeys = String(formData.get("validateForeignKeys")) !== "false";
      const colsRaw = formData.get("selectedCollections");
      if (typeof colsRaw === "string" && colsRaw.trim()) {
        selectedCollections = JSON.parse(colsRaw);
      }
    } else {
      const body = await req.json();
      action = body?.action || "inspect";
      filename = body?.filename || filename;
      validateUploadFilename(filename);
      rawText = String(body?.rawText || "");
      if (Buffer.byteLength(rawText, "utf8") > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Backup payload exceeds 50MB limit" },
          { status: 400 }
        );
      }
      mode = body?.mode || "merge";
      selectedCollections = Array.isArray(body?.selectedCollections)
        ? body.selectedCollections
        : undefined;
      conflictStrategy = body?.conflictStrategy || "skip";
      confirmDestructive = Boolean(body?.confirmDestructive);
      validateForeignKeys = body?.validateForeignKeys !== false;
    }

    if (action === "inspect") {
      const inspection = await inspectBackupContent(rawText);
      return NextResponse.json({ inspection, filename });
    }

    if (action === "execute") {
      if (!["full", "merge", "selective", "data_only"].includes(mode)) {
        return NextResponse.json({ error: "Invalid import mode" }, { status: 400 });
      }

      const result = await executeDatabaseImport(rawText, {
        mode,
        selectedCollections,
        conflictStrategy,
        confirmDestructive,
        validateForeignKeys,
        filename,
        actor,
      });

      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Import request failed" },
      { status: 400 }
    );
  }
}
