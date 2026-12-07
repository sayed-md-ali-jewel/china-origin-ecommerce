import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import Product from "../models/Product";
import { slugify } from "../lib/utils";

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

// High-resolution Unsplash fashion images pool
const MENS_IMAGES = [
  "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1542272604-780c96856592?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1516257984-b1b4d707412e?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1578932750294-f5075e85f44a?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1504593811423-6dd665756598?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?q=80&w=900&auto=format&fit=crop",
];

const WOMENS_IMAGES = [
  "https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1539533018447-63fcce667823?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1496747611176-843222e1e57c?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1518049362265-d5b2a6467637?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1554412933-514a83d2f3c8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1520591799316-6b30425429aa?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1508427953056-b00b8d78ebf5?q=80&w=900&auto=format&fit=crop",
];

const KIDS_IMAGES = [
  "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1522771930-78848d9293e8?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1471286174890-9c112ffca564?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1508807526345-15e9b5f4eaff?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1543332164-6e82f355badc?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1516627145497-ae6968895b74?q=80&w=900&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1476820865390-c52aeebb9891?q=80&w=900&auto=format&fit=crop",
];

const COLOR_PALETTES = [
  { name: "Crisp White", hex: "#FFFFFF" },
  { name: "Jet Black", hex: "#111111" },
  { name: "Navy Blue", hex: "#1B2A4A" },
  { name: "Heather Gray", hex: "#8E9196" },
  { name: "Charcoal Gray", hex: "#36454F" },
  { name: "Camel", hex: "#C19A6B" },
  { name: "Burgundy", hex: "#631A24" },
  { name: "Olive Green", hex: "#4B5320" },
  { name: "Desert Sand", hex: "#D2BBA0" },
  { name: "Vintage Indigo", hex: "#2E4765" },
  { name: "Oatmeal Heather", hex: "#D9D0C7" },
  { name: "Forest Green", hex: "#1F422F" },
  { name: "Rose Blush", hex: "#E8C5C8" },
  { name: "Khaki", hex: "#C3B091" },
  { name: "Emerald Green", hex: "#097969" },
  { name: "Champagne Gold", hex: "#F7E7CE" },
  { name: "Mint Green", hex: "#98FF98" },
  { name: "Royal Blue", hex: "#4169E1" },
  { name: "Terracotta", hex: "#E2725B" },
  { name: "Dusty Rose", hex: "#DCAE96" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Lemon Yellow", hex: "#FFF44F" },
  { name: "Coral Pink", hex: "#F88379" },
  { name: "Mocha Brown", hex: "#4A3B32" },
  { name: "Lavender Fog", hex: "#E6E6FA" },
  { name: "Teal Sapphire", hex: "#008080" },
  { name: "Sage Mist", hex: "#9CAF88" },
  { name: "Copper Rust", hex: "#B87333" },
  { name: "Midnight Plum", hex: "#2E1A47" },
  { name: "Amber Ochre", hex: "#FFBF00" },
];

const MENS_SUB_CATEGORIES = [
  "Shirts",
  "T-Shirts",
  "Polo",
  "Jeans",
  "Pants",
  "Panjabi",
  "Sweaters",
  "Jackets",
  "Hoodies",
  "Blazers",
  "Shorts",
  "Chinos",
];

const WOMENS_SUB_CATEGORIES = [
  "Dresses",
  "Kurtis",
  "Pants",
  "Coats",
  "Sweaters",
  "Tops",
  "Blazers",
  "Skirts",
  "Loungewear",
  "Abayas",
  "Jumpsuits",
  "Tunics",
];

const KIDS_SUB_CATEGORIES = [
  "Boys Clothing",
  "Girls Clothing",
  "Baby",
  "Hoodies",
  "T-Shirts",
  "Pants",
  "Dresses",
  "Sleepwear",
  "Rompers",
];

const ADJECTIVES = [
  "Signature",
  "Tailored",
  "Vintage",
  "Oversized",
  "Artisanal",
  "Slim-Fit",
  "Relaxed",
  "Heritage",
  "Minimalist",
  "Classic",
  "Textured",
  "Lightweight",
  "Heavyweight",
  "Waterproof",
  "Premium",
  "Brushed",
  "Pleated",
  "Structured",
  "Breathable",
  "Seamless",
  "Modern",
  "Bespoke",
  "Everyday",
  "Chic",
  "Elevated",
  "Urban",
  "Refined",
  "Contemporary",
  "Essential",
  "All-Season",
  "Luxe",
  "Effortless",
];

const FABRICS = [
  "Egyptian Cotton",
  "Japanese Selvedge Denim",
  "Merino Wool",
  "Mongolian Cashmere",
  "Belgian Flax Linen",
  "Mulberry Silk",
  "Pima Cotton",
  "French Terry Fleece",
  "Micro-Georgette",
  "Washed Corduroy",
  "Organic Chambray",
  "Pique Cotton",
  "Cotton Twill",
  "Oxford Weave",
  "Raw Tussar Silk",
  "Heavyweight Slub",
  "Brushed Flannel",
  "Super 130s Wool",
  "Double-Knit Ponte",
  "Modal Rib",
];

const BRANDS = [
  "AURA Atelier",
  "AURA Men",
  "AURA Femme",
  "AURA Junior",
  "AURA Raw",
  "AURA Knitwear",
  "AURA Heritage",
  "AURA Sport",
  "AURA Sartorial",
  "AURA Resort",
];

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function seedProducts(minimumToAdd = 5000) {
  console.log(`Connecting to MongoDB to add at least ${minimumToAdd} products...`);
  await mongoose.connect(MONGODB_URI);
  console.log("Connected successfully to MongoDB.");

  const initialCount = await Product.countDocuments();
  console.log(`Initial products currently in database: ${initialCount}`);

  // We add minimumToAdd products to ensure there are plenty of new variant products
  const productsToGenerate = minimumToAdd;
  console.log(`Generating and inserting ${productsToGenerate} new products with distinct colors, sizes, and variants...`);

  const BATCH_SIZE = 250;
  let createdSoFar = 0;

  for (let batchStart = 0; batchStart < productsToGenerate; batchStart += BATCH_SIZE) {
    const batchLength = Math.min(BATCH_SIZE, productsToGenerate - batchStart);
    const batch: any[] = [];

    for (let i = 0; i < batchLength; i++) {
      const globalIdx = initialCount + batchStart + i + 1;
      const uniqueSuffix = crypto.randomBytes(3).toString("hex");

      // Category distribution: 38% Men, 38% Women, 24% Kids
      let category: "men" | "women" | "kids" = "men";
      const catRoll = globalIdx % 100;
      if (catRoll < 38) category = "men";
      else if (catRoll < 76) category = "women";
      else category = "kids";

      let subCategory = "";
      let imagePool: string[] = [];
      let sizeOptions: string[] = [];

      if (category === "men") {
        subCategory = getRandomItem(MENS_SUB_CATEGORIES);
        imagePool = MENS_IMAGES;
        sizeOptions =
          subCategory === "Jeans" || subCategory === "Pants" || subCategory === "Chinos"
            ? ["30", "32", "34", "36", "38"]
            : subCategory === "Panjabi"
            ? ["38", "40", "42", "44", "46"]
            : subCategory === "Blazers"
            ? ["38R", "40R", "42R", "44R"]
            : ["S", "M", "L", "XL", "2XL"];
      } else if (category === "women") {
        subCategory = getRandomItem(WOMENS_SUB_CATEGORIES);
        imagePool = WOMENS_IMAGES;
        sizeOptions =
          subCategory === "Kurtis" || subCategory === "Abayas"
            ? ["S", "M", "L", "XL", "2XL"]
            : ["XS", "S", "M", "L", "XL"];
      } else {
        subCategory = getRandomItem(KIDS_SUB_CATEGORIES);
        imagePool = KIDS_IMAGES;
        sizeOptions =
          subCategory === "Baby" || subCategory === "Rompers"
            ? ["0-3M", "3-6M", "6-12M", "12-18M"]
            : ["3Y", "4Y", "6Y", "8Y", "10Y", "12Y"];
      }

      const adj = getRandomItem(ADJECTIVES);
      const fabric = getRandomItem(FABRICS);
      const singularSub = subCategory.replace(/s$/, "");
      const title = `${adj} ${fabric} ${singularSub} ${globalIdx}`;
      const slug = `${slugify(title)}-${uniqueSuffix}`;

      // Pick 2 to 5 distinct colors for this product
      const colorCount = getRandomNumber(2, 5);
      const shuffledColors = [...COLOR_PALETTES].sort(() => 0.5 - Math.random()).slice(0, colorCount);

      // Color-specific images
      const productImages: string[] = [];
      const colorObjs = shuffledColors.map((col, cIdx) => {
        const colorImg = imagePool[(globalIdx * 5 + cIdx) % imagePool.length];
        productImages.push(colorImg);
        return {
          _id: new mongoose.Types.ObjectId().toString(),
          name: col.name,
          hex: col.hex,
          images: [colorImg],
          order: cIdx,
          priceOverride: null,
        };
      });

      // Price calculation
      const basePrice = getRandomNumber(24, 280);
      const hasDiscount = Math.random() > 0.35;
      const discountPercentage = hasDiscount ? getRandomNumber(10, 30) : 0;
      const salePrice = hasDiscount ? Math.round(basePrice * (1 - discountPercentage / 100)) : null;

      // Sizes with size price override (+ $4 on 2XL / 44 / 12Y)
      const sizeObjs = sizeOptions.map((sz, sIdx) => {
        const hasSizeOverride = sz === "2XL" || sz === "44" || sz === "12Y";
        return {
          _id: new mongoose.Types.ObjectId().toString(),
          name: sz,
          order: sIdx,
          priceOverride: hasSizeOverride ? (salePrice || basePrice) + 4 : null,
        };
      });

      // Variants matrix: colorId x size
      const slugPrefix = slug.replace(/[^A-Za-z0-9]/g, "").slice(0, 5).toUpperCase();
      const variants: any[] = [];

      for (const c of colorObjs) {
        for (const s of sizeObjs) {
          const isLow = Math.random() < 0.07; // 7% chance of low stock for UI testing
          const stock = isLow ? getRandomNumber(1, 3) : getRandomNumber(15, 90);
          const colorCode = c.name.slice(0, 3).toUpperCase();
          const sku = `AUR-${category[0].toUpperCase()}-${slugPrefix}-${colorCode}-${s.name}`;

          variants.push({
            _id: new mongoose.Types.ObjectId().toString(),
            sku,
            colorId: c._id,
            size: s.name,
            priceOverride: s.priceOverride ?? null,
            stock,
          });
        }
      }

      // Media list
      const media = colorObjs.map((c, mIdx) => ({
        _id: new mongoose.Types.ObjectId().toString(),
        type: "image",
        url: c.images[0],
        provider: "upload",
        poster: c.images[0],
        colorId: c._id,
        order: mIdx,
        isCover: mIdx === 0,
      }));

      // 4% of products get a video showcase
      if (globalIdx % 25 === 0) {
        media.push({
          _id: new mongoose.Types.ObjectId().toString(),
          type: "video",
          url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          provider: "youtube",
          poster: productImages[0],
          colorId: colorObjs[0]._id,
          order: media.length,
          isCover: false,
        });
      }

      const isBulkAvailable = Math.random() > 0.35; // 65% available for bulk/wholesale
      const bulkTiers = isBulkAvailable
        ? [
            { minQty: 10, discountPercent: getRandomNumber(5, 8) },
            { minQty: 50, discountPercent: getRandomNumber(12, 18) },
            { minQty: 100, discountPercent: getRandomNumber(22, 30) },
          ]
        : [];

      const bulkPricing = bulkTiers.map((t) => ({
        minQty: t.minQty,
        maxQty: t.minQty * 2,
        pricePerUnit: Math.round((salePrice || basePrice) * (1 - t.discountPercent / 100)),
      }));

      batch.push({
        title,
        slug,
        description: `Premium garment manufacturing with our ${adj.toLowerCase()} ${singularSub.toLowerCase()}. Tailored from ${fabric.toLowerCase()} for superior comfort, breathable drape, and refined durability. Available for retail purchase or custom B2B production runs.`,
        category,
        subCategory,
        brand: getRandomItem(BRANDS),
        price: basePrice,
        discountPrice: salePrice || 0,
        basePrice,
        salePrice,
        images: productImages,
        colors: colorObjs,
        sizes: sizeObjs,
        variants,
        media,
        bulkTiers,
        bulkPricing,
        tags: [category, subCategory.toLowerCase(), fabric.toLowerCase().split(" ")[0], adj.toLowerCase()],
        isFeatured: Math.random() < 0.08,
        isNewArrival: Math.random() < 0.15,
        ratingAvg: parseFloat((Math.random() * (5.0 - 4.3) + 4.3).toFixed(1)),
        ratingCount: getRandomNumber(4, 90),
        moq: isBulkAvailable ? getRandomNumber(10, 30) : 1,
        isBulkAvailable,
        sizeSetPacks: isBulkAvailable ? "10 pcs pre-pack: 2S-3M-3L-2XL" : "",
      });
    }

    await Product.insertMany(batch, { ordered: false });
    createdSoFar += batch.length;
    console.log(`Inserted ${createdSoFar}/${productsToGenerate} products... (Total DB: ${initialCount + createdSoFar})`);
  }

  const finalCount = await Product.countDocuments();
  console.log("==================================================");
  console.log(`SUCCESS: Total products in MongoDB database now: ${finalCount}`);
  console.log("==================================================");

  await mongoose.disconnect();
}

// Execute directly if run via CLI
if (require.main === module) {
  const countArg = process.argv.find((arg) => arg.startsWith("--count="));
  const count = countArg ? parseInt(countArg.split("=")[1]) : 5000;
  seedProducts(count).catch((err) => {
    console.error("Seeding error:", err);
    process.exit(1);
  });
}
