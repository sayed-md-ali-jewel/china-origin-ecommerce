import { NextResponse } from "next/server";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import { calculateProductPrice } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let parsedRows: Array<{
      productIdentifier: string;
      size: string;
      color: string;
      quantity: number;
    }> = [];

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith(".csv")) {
      const csvString = buffer.toString("utf-8");
      const result = Papa.parse<any>(csvString, {
        header: true,
        skipEmptyLines: true,
      });

      parsedRows = result.data.map((row: any) => ({
        productIdentifier: (row.slug || row.sku || row.productId || row.title || "").trim(),
        size: (row.size || "M").trim(),
        color: (row.color || "Standard").trim(),
        quantity: parseInt(row.quantity || row.qty || "1", 10),
      }));
    } else if (fileName.endsWith(".xlsx") || fileName.endsWith(".xls")) {
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      parsedRows = rows.map((row: any) => ({
        productIdentifier: (row.slug || row.sku || row.productId || row.title || "").toString().trim(),
        size: (row.size || "M").toString().trim(),
        color: (row.color || "Standard").toString().trim(),
        quantity: parseInt(row.quantity || row.qty || "1", 10),
      }));
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a .csv or .xlsx spreadsheet." },
        { status: 400 }
      );
    }

    if (parsedRows.length === 0) {
      return NextResponse.json(
        { error: "The uploaded spreadsheet contains no readable rows." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const validatedItems: any[] = [];
    const errors: Array<{ row: number; identifier: string; error: string }> = [];
    let grandEstimatedTotal = 0;
    let totalPieces = 0;

    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      const rowNumber = i + 2; // account for header line

      if (!row.productIdentifier) {
        errors.push({ row: rowNumber, identifier: "Empty", error: "Missing product identifier (slug/sku)" });
        continue;
      }

      if (isNaN(row.quantity) || row.quantity < 1) {
        errors.push({ row: rowNumber, identifier: row.productIdentifier, error: "Invalid quantity specified" });
        continue;
      }

      // Find product by slug or title or ID
      let product = null;
      if (row.productIdentifier.length === 24) {
        product = await Product.findById(row.productIdentifier);
      }
      if (!product) {
        product = await Product.findOne({
          $or: [
            { slug: row.productIdentifier.toLowerCase() },
            { title: { $regex: new RegExp(`^${row.productIdentifier}$`, "i") } },
          ],
        });
      }

      if (!product) {
        errors.push({
          row: rowNumber,
          identifier: row.productIdentifier,
          error: "Product not found in catalog",
        });
        continue;
      }

      // Check MOQ
      if (product.moq && row.quantity < product.moq) {
        errors.push({
          row: rowNumber,
          identifier: product.title,
          error: `Minimum order quantity is ${product.moq} pcs (requested: ${row.quantity})`,
        });
      }

      // Pricing calculation
      const pricing = calculateProductPrice(product, row.quantity);
      grandEstimatedTotal += pricing.totalPrice;
      totalPieces += row.quantity;

      validatedItems.push({
        rowNumber,
        productId: product._id,
        title: product.title,
        slug: product.slug,
        image: product.images[0] || "/placeholder.jpg",
        size: row.size,
        color: row.color,
        quantity: row.quantity,
        unitPrice: pricing.unitPrice,
        totalPrice: pricing.totalPrice,
        isBulkTierApplied: pricing.isBulkRate,
        moq: product.moq,
      });
    }

    return NextResponse.json({
      success: true,
      validatedItems,
      totalPieces,
      grandEstimatedTotal: Math.round(grandEstimatedTotal * 100) / 100,
      errors,
      validRowCount: validatedItems.length,
      errorCount: errors.length,
    });
  } catch (error: any) {
    console.error("Bulk upload parse error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process bulk upload file" },
      { status: 500 }
    );
  }
}

