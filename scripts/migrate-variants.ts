import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import Product from "../models/Product";
import { STANDARD_COLORS } from "../lib/constants";

// Load .env.local if present
try {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || "";
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        if (!process.env[key]) process.env[key] = value;
      }
    }
  }
} catch {
  // Ignore
}

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/aura_apparel";

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111111",
  "jet black": "#111111",
  white: "#FFFFFF",
  "crisp white": "#FFFFFF",
  navy: "#1B2A4A",
  "navy blue": "#1B2A4A",
  gray: "#8E9196",
  grey: "#8E9196",
  "heather gray": "#8E9196",
  sand: "#D2BBA0",
  "desert sand": "#D2BBA0",
  olive: "#4B5320",
  "olive green": "#4B5320",
  burgundy: "#631A24",
  camel: "#C19A6B",
  brown: "#5c4033",
  blue: "#2563eb",
  red: "#dc2626",
  green: "#16a34a",
  yellow: "#eab308",
  pink: "#ec4899",
  beige: "#f5f5dc",
};

function getHex(name: string): string {
  const norm = name.toLowerCase().trim();
  if (COLOR_HEX_MAP[norm]) return COLOR_HEX_MAP[norm];
  const found = STANDARD_COLORS.find((c) => c.name.toLowerCase() === norm);
  return found ? found.hex : "#333333";
}

async function runMigration() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run") || !args.includes("--execute");

  console.log("==================================================");
  console.log(`[Product Variant & Pricing Migration] Mode: ${isDryRun ? "DRY-RUN (No DB Writes)" : "EXECUTE (Writing to DB)"}`);
  console.log("==================================================");

  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB.");

  const products = await Product.find({});
  console.log(`Found ${products.length} products to inspect.\n`);

  let migratedCount = 0;

  for (const product of products) {
    let needsUpdate = false;
    const updatePayload: any = {};

    // 1. Migrate Colors
    let newColors: any[] = [];
    const rawColors = product.colors || [];
    const hasLegacyColors = rawColors.some((c: any) => typeof c === "string");

    if (hasLegacyColors || !product.colors || product.colors.length === 0) {
      needsUpdate = true;
      const colorNames = rawColors.length > 0
        ? rawColors.map((c: any) => (typeof c === "string" ? c : c.name))
        : ["Standard"];

      newColors = colorNames.map((name: string, index: number) => {
        // Associate corresponding image if available
        const colorImg = product.images && product.images[index % product.images.length]
          ? [product.images[index % product.images.length]]
          : (product.images || []);

        return {
          _id: new mongoose.Types.ObjectId().toString(),
          name: name.trim(),
          hex: getHex(name),
          images: colorImg,
          order: index,
          priceOverride: null,
        };
      });
      updatePayload.colors = newColors;
    } else {
      newColors = product.colors as any[];
    }

    // 2. Migrate Sizes
    let newSizes: any[] = [];
    const rawSizes = product.sizes || [];
    const hasLegacySizes = rawSizes.some((s: any) => typeof s === "string");

    if (hasLegacySizes || !product.sizes || product.sizes.length === 0) {
      needsUpdate = true;
      const sizeNames = rawSizes.length > 0
        ? rawSizes.map((s: any) => (typeof s === "string" ? s : s.name))
        : ["M"];

      newSizes = sizeNames.map((name: string, index: number) => ({
        _id: new mongoose.Types.ObjectId().toString(),
        name: name.trim(),
        order: index,
        priceOverride: null,
      }));
      updatePayload.sizes = newSizes;
    } else {
      newSizes = product.sizes as any[];
    }

    // 3. Migrate BasePrice & SalePrice
    if (!product.basePrice) {
      needsUpdate = true;
      updatePayload.basePrice = product.price;
    }
    if (product.salePrice === undefined) {
      needsUpdate = true;
      updatePayload.salePrice =
        product.discountPrice && product.discountPrice > 0 ? product.discountPrice : null;
    }

    // 4. Generate Variants (Color x Size matrix with carried stock)
    if (!product.variants || product.variants.length === 0 || needsUpdate) {
      needsUpdate = true;
      const variants: any[] = [];
      const stockMap = new Map<string, number>();

      if (product.variantsStock && product.variantsStock.length > 0) {
        for (const vs of product.variantsStock) {
          const key = `${vs.color.toLowerCase().trim()}_${vs.size.toLowerCase().trim()}`;
          stockMap.set(key, vs.stock);
        }
      }

      const slugPrefix = (product.slug || "PRD").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

      for (const color of newColors) {
        for (const size of newSizes) {
          const colorName = typeof color === "string" ? color : color.name;
          const colorId = typeof color === "object" && color._id ? color._id : colorName;
          const sizeName = typeof size === "string" ? size : size.name;

          const stockKey = `${colorName.toLowerCase().trim()}_${sizeName.toLowerCase().trim()}`;
          const existingStock = stockMap.get(stockKey) ?? 25; // default 25 if not previously specified

          const colorCode = colorName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase();
          const sizeCode = sizeName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
          const sku = `${slugPrefix}-${colorCode}-${sizeCode}`;

          variants.push({
            _id: new mongoose.Types.ObjectId().toString(),
            sku,
            colorId: colorId.toString(),
            size: sizeName,
            priceOverride: null,
            stock: existingStock,
          });
        }
      }

      updatePayload.variants = variants;
    }

    if (needsUpdate) {
      migratedCount++;
      console.log(`[Product: ${product.title}] (${product.slug})`);
      console.log(`  -> Colors: ${updatePayload.colors ? updatePayload.colors.length : newColors.length}`);
      console.log(`  -> Sizes: ${updatePayload.sizes ? updatePayload.sizes.length : newSizes.length}`);
      console.log(`  -> Variants generated: ${updatePayload.variants ? updatePayload.variants.length : 0}`);
      console.log(`  -> Base Price: $${updatePayload.basePrice ?? product.basePrice ?? product.price}, Sale: ${updatePayload.salePrice ?? product.salePrice}`);

      if (!isDryRun) {
        await Product.updateOne({ _id: product._id }, { $set: updatePayload });
        console.log(`  ✓ Updated in database.`);
      }
    }
  }

  console.log("\n==================================================");
  if (isDryRun) {
    console.log(`Dry-run complete. ${migratedCount} products would be updated.`);
    console.log(`To apply changes, run: tsx scripts/migrate-variants.ts --execute`);
  } else {
    console.log(`Migration complete! Successfully updated ${migratedCount} products in database.`);
  }
  console.log("==================================================");

  await mongoose.disconnect();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

