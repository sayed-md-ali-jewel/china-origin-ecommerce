import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageInventory, isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import StockMovement from "@/models/StockMovement";
import AuditLog from "@/models/AuditLog";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const styleId = searchParams.get("styleId")?.trim().toLowerCase() || "";
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const stockFilter = searchParams.get("stockFilter") || "all";
    const category = searchParams.get("category") || "all";

    const productQuery: any = {};
    if (category !== "all") productQuery.category = category;

    const [products, orders, movements] = await Promise.all([
      Product.find(productQuery).sort({ createdAt: -1 }).lean(),
      Order.find({ orderStatus: { $ne: "cancelled" } })
        .select("items")
        .lean(),
      StockMovement.find({}).sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    // Aggregate sold quantities by productId + color + size and by sku
    const soldBySku = new Map<string, number>();
    const soldByKey = new Map<string, number>();

    orders.forEach((ord: any) => {
      (ord.items || []).forEach((it: any) => {
        const qty = it.quantity || it.qty || 1;
        if (it.sku) {
          soldBySku.set(it.sku, (soldBySku.get(it.sku) || 0) + qty);
        }
        const key = `${it.product?.toString() || it.productId}_${it.color}_${it.size}`;
        soldByKey.set(key, (soldByKey.get(key) || 0) + qty);
      });
    });

    const rows: any[] = [];
    products.forEach((p: any) => {
      const pStyleId = p.styleId || p.slug || "";
      const purchasePrice = p.purchasePrice || 0;
      const baseSelling = p.salePrice || p.basePrice || p.price || 0;

      if (p.variants && p.variants.length > 0) {
        p.variants.forEach((v: any) => {
          const colorObj = (p.colors || []).find(
            (c: any) => c._id?.toString() === v.colorId || c.name === v.colorId
          );
          const colorName = colorObj?.name || v.colorId || "Default";
          const sku = v.sku || `${pStyleId}-${colorName}-${v.size}`;
          const soldQty =
            soldBySku.get(sku) ??
            soldByKey.get(`${p._id.toString()}_${colorName}_${v.size}`) ??
            0;
          const remainingStock = v.stock || 0;
          const availableQty = remainingStock + soldQty;
          const sellingPrice = v.priceOverride ?? baseSelling;

          rows.push({
            productId: p._id.toString(),
            productTitle: p.title,
            category: p.category,
            styleId: pStyleId,
            sku,
            color: colorName,
            size: v.size,
            availableQty,
            soldQty,
            remainingStock,
            purchasePrice,
            sellingPrice,
            createdAt: p.createdAt,
          });
        });
      } else if (p.variantsStock && p.variantsStock.length > 0) {
        p.variantsStock.forEach((vs: any) => {
          const sku = `${pStyleId}-${vs.color}-${vs.size}`;
          const soldQty = soldByKey.get(`${p._id.toString()}_${vs.color}_${vs.size}`) || 0;
          const remainingStock = vs.stock || 0;
          rows.push({
            productId: p._id.toString(),
            productTitle: p.title,
            category: p.category,
            styleId: pStyleId,
            sku,
            color: vs.color,
            size: vs.size,
            availableQty: remainingStock + soldQty,
            soldQty,
            remainingStock,
            purchasePrice,
            sellingPrice: baseSelling,
            createdAt: p.createdAt,
          });
        });
      }
    });

    const filteredRows = rows.filter((r) => {
      if (styleId && !r.styleId.toLowerCase().includes(styleId)) return false;
      if (
        search &&
        !r.productTitle.toLowerCase().includes(search) &&
        !r.styleId.toLowerCase().includes(search) &&
        !r.sku.toLowerCase().includes(search) &&
        !r.color.toLowerCase().includes(search)
      ) {
        return false;
      }
      if (stockFilter === "low" && (r.remainingStock === 0 || r.remainingStock > 10)) return false;
      if (stockFilter === "out" && r.remainingStock > 0) return false;
      return true;
    });

    return NextResponse.json({
      items: filteredRows,
      movements,
      summary: {
        totalVariants: filteredRows.length,
        totalRemainingStock: filteredRows.reduce((s, r) => s + r.remainingStock, 0),
        totalSoldQty: filteredRows.reduce((s, r) => s + r.soldQty, 0),
        lowStockCount: filteredRows.filter((r) => r.remainingStock > 0 && r.remainingStock <= 10).length,
        outOfStockCount: filteredRows.filter((r) => r.remainingStock === 0).length,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load inventory" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageInventory(actor.role)) {
      return NextResponse.json(
        { error: "Manager or Admin permission required to adjust stock" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json();
    const { productId, sku, color, size, type, quantity, note = "" } = body;

    const qty = Math.abs(Number(quantity) || 0);
    if (!productId || qty <= 0) {
      return NextResponse.json({ error: "Valid product and quantity > 0 required" }, { status: 400 });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    let previousStock = 0;
    let newStock = 0;
    let found = false;

    if (product.variants && product.variants.length > 0) {
      const idx = product.variants.findIndex(
        (v: any) =>
          (sku && v.sku === sku) ||
          (v.size === size && v.colorId === color)
      );
      if (idx !== -1) {
        previousStock = product.variants[idx].stock || 0;
        const delta =
          type === "stock_in" || type === "return"
            ? qty
            : type === "adjustment"
            ? Number(quantity)
            : -qty;
        newStock = Math.max(0, previousStock + delta);
        product.variants[idx].stock = newStock;
        found = true;
      }
    } else if (product.variantsStock && product.variantsStock.length > 0) {
      const idx = product.variantsStock.findIndex(
        (vs: any) => vs.size === size && vs.color === color
      );
      if (idx !== -1) {
        previousStock = product.variantsStock[idx].stock || 0;
        const delta =
          type === "stock_in" || type === "return"
            ? qty
            : type === "adjustment"
            ? Number(quantity)
            : -qty;
        newStock = Math.max(0, previousStock + delta);
        product.variantsStock[idx].stock = newStock;
        found = true;
      }
    }

    if (!found) {
      return NextResponse.json({ error: "Matching SKU/variant not found" }, { status: 404 });
    }

    await product.save();

    const movement = await StockMovement.create({
      product: product._id,
      productTitle: product.title,
      styleId: (product as any).styleId || product.slug,
      sku: sku || product.slug,
      color: color || "",
      size: size || "",
      type,
      quantity: newStock - previousStock,
      previousStock,
      newStock,
      reference: "Inventory Adjustment",
      note,
      performedBy: actor.id,
      performedByName: actor.name || actor.email,
    });

    await AuditLog.create({
      action: `STOCK_${String(type).toUpperCase()}`,
      module: "inventory",
      entityId: product._id.toString(),
      summary: `${type} on ${product.title} (${sku}): ${previousStock} -> ${newStock}`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({ movement, previousStock, newStock });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update stock" },
      { status: 500 }
    );
  }
}
