import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import User from "../models/User";
import Product from "../models/Product";
import Review from "../models/Review";
import BulkQuote from "../models/BulkQuote";
import BulkRequest from "../models/BulkRequest";
import Coupon from "../models/Coupon";
import Order from "../models/Order";
import { generateOrderNumber, generateInvoiceNumber, generateQuoteNumber } from "../lib/utils";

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
  "Crisp White": "#FFFFFF",
  "Jet Black": "#111111",
  "Navy Blue": "#1B2A4A",
  "Heather Gray": "#8E9196",
  "Charcoal Gray": "#36454F",
  Camel: "#C19A6B",
  Burgundy: "#631A24",
  Olive: "#4B5320",
  "Olive Green": "#4B5320",
  "Desert Sand": "#D2BBA0",
  "Vintage Indigo": "#2E4765",
  "Oatmeal Heather": "#D9D0C7",
  "Forest Green": "#1F422F",
  "Rose Blush": "#E8C5C8",
  Khaki: "#C3B091",
  "Emerald Green": "#097969",
  "Champagne Gold": "#F7E7CE",
  "Mint Green": "#98FF98",
  "Royal Blue": "#4169E1",
  "Ruby Red": "#9B111E",
  Terracotta: "#E2725B",
  "Ivory Cream": "#FFFFF0",
  "Dusty Rose": "#DCAE96",
  "Sky Blue": "#87CEEB",
  "Lemon Yellow": "#FFF44F",
  "Coral Pink": "#F88379",
};

export async function runFullSeed() {
  console.log("Connecting to MongoDB for database seeding...");
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB successfully.");

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    BulkQuote.deleteMany({}),
    BulkRequest.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
  ]);
  console.log("Cleared all existing collections.");

  // ==========================================
  // 1. Create Users
  // ==========================================
  const adminPassword = await bcrypt.hash("admin123456", 12);
  const wholesalePassword = await bcrypt.hash("wholesale123456", 12);
  const userPassword = await bcrypt.hash("buyer123456", 12);

  const adminUser = await User.create({
    name: "Alexander Vance",
    email: "admin@auraapparel.com",
    password: adminPassword,
    role: "admin",
    phone: "+1 (800) 555-0199",
    accountType: "retail",
    wholesaleStatus: "none",
    addresses: [
      {
        street: "740 Fashion Avenue, 14th Floor",
        city: "New York",
        state: "NY",
        postalCode: "10018",
        country: "United States",
        isDefault: true,
      },
    ],
  });

  const wholesaleUser = await User.create({
    name: "Elena Rostova",
    email: "wholesale@acmebrand.com",
    password: wholesalePassword,
    role: "user",
    phone: "+1 (555) 782-9011",
    accountType: "wholesale",
    wholesaleStatus: "approved",
    businessName: "Acme Luxury Apparel Group LLC",
    taxId: "BIN-99201944",
    customDiscount: 20, // 20% wholesale partner discount
    addresses: [
      {
        street: "420 Commercial Parkway, Suite 300",
        city: "Chicago",
        state: "IL",
        postalCode: "60607",
        country: "United States",
        isDefault: true,
      },
    ],
  });

  const retailUser = await User.create({
    name: "Marcus Sterling",
    email: "buyer@example.com",
    password: userPassword,
    role: "user",
    phone: "+1 (555) 431-8899",
    accountType: "retail",
    wholesaleStatus: "none",
    addresses: [
      {
        street: "128 Mercer Street, Apt 4B",
        city: "New York",
        state: "NY",
        postalCode: "10012",
        country: "United States",
        isDefault: true,
      },
    ],
  });

  const bangladeshiUser = await User.create({
    name: "Tanvir Ahmed",
    email: "tanvir@dhakaretail.com",
    password: userPassword,
    role: "user",
    phone: "+880 1712-345678",
    accountType: "retail",
    wholesaleStatus: "none",
    addresses: [
      {
        street: "House 42, Road 11, Block D, Banani",
        city: "Dhaka",
        state: "Dhaka",
        postalCode: "1213",
        country: "Bangladesh",
        isDefault: true,
      },
    ],
  });

  const pendingWholesaleUser = await User.create({
    name: "Farhan Chowdhury",
    email: "corporate@bexiwear.com",
    password: wholesalePassword,
    role: "user",
    phone: "+880 1819-876543",
    accountType: "wholesale",
    wholesaleStatus: "pending",
    businessName: "BexiWear Brands Limited",
    taxId: "TIN-883920114",
    customDiscount: 0,
    addresses: [
      {
        street: "Nasirabad Industrial Area, Plot 14",
        city: "Chittagong",
        state: "Chittagong",
        postalCode: "4000",
        country: "Bangladesh",
        isDefault: true,
      },
    ],
  });

  console.log(`Created 5 users (Admin, Approved Wholesale, Retail Buyer, Bangladeshi Buyer, Pending Wholesale).`);

  // ==========================================
  // 2. Comprehensive Products Dataset
  // ==========================================
  const rawProducts = [
    // ------------------------------------------
    // MEN'S APPAREL
    // ------------------------------------------
    {
      title: "Signature Egyptian Cotton Shirt",
      slug: "signature-egyptian-cotton-shirt",
      description: "Tailored from 120s two-ply Giza Egyptian cotton with a classic spread collar, mother-of-pearl buttons, and French seams. Ideal for both boardroom elegance and commercial uniform distribution.",
      category: "men",
      subCategory: "Shirts",
      brand: "AURA Men",
      price: 110,
      discountPrice: 89,
      images: [
        "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["S", "M", "L", "XL", "2XL"],
      colors: [
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Heather Gray",
          hex: "#8E9196",
          images: [
            "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["cotton", "formal", "tailored", "luxury", "bestseller"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      ratingCount: 42,
      moq: 20,
      isBulkAvailable: true,
      sizeSetPacks: "6 pcs pre-pack: 1S-2M-2L-1XL",
      bulkTiers: [
        { minQty: 10, discountPercent: 8 },
        { minQty: 50, discountPercent: 15 },
        { minQty: 100, discountPercent: 25 },
      ],
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
    {
      title: "Raw Selvedge Denim Jeans",
      slug: "raw-selvedge-denim-jeans",
      description: "14.5 oz Japanese shuttle-loom selvedge denim in a clean straight-tapered silhouette with antique brass rivets and vegetable-tanned leather waistband patch.",
      category: "men",
      subCategory: "Jeans",
      brand: "AURA Raw",
      price: 145,
      discountPrice: 0,
      images: [
        "https://images.unsplash.com/photo-1542272604-780c96856592?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["30", "32", "34", "36", "38"],
      colors: [
        {
          name: "Jet Black",
          hex: "#111111",
          images: [
            "https://images.unsplash.com/photo-1542272604-780c96856592?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Vintage Indigo",
          hex: "#2E4765",
          images: [
            "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["selvedge", "raw denim", "menswear", "bestseller"],
      isFeatured: true,
      isNewArrival: true,
      ratingAvg: 4.8,
      ratingCount: 29,
      moq: 25,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 25, discountPercent: 10 },
        { minQty: 50, discountPercent: 18 },
        { minQty: 100, discountPercent: 28 },
      ],
    },
    {
      title: "Merino Wool Cashmere Sweater",
      slug: "merino-wool-cashmere-sweater",
      description: "Knitted from a sumptuous 70/30 blend of Australian extra-fine merino wool and Grade-A Mongolian cashmere with ribbed cuffs and reinforced neckline.",
      category: "men",
      subCategory: "Sweaters",
      brand: "AURA Knitwear",
      price: 135,
      discountPrice: 115,
      images: [
        "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["S", "M", "L", "XL", "2XL"],
      colors: [
        {
          name: "Oatmeal Heather",
          hex: "#D9D0C7",
          images: [
            "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Camel",
          hex: "#C19A6B",
          images: [
            "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Burgundy",
          hex: "#631A24",
          images: [
            "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["merino", "cashmere", "winter", "luxury"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 5.0,
      ratingCount: 34,
      moq: 15,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 15, discountPercent: 8 },
        { minQty: 40, discountPercent: 16 },
        { minQty: 80, discountPercent: 24 },
      ],
    },
    {
      title: "Heavyweight Pique Polo Shirt",
      slug: "heavyweight-pique-polo-shirt",
      description: "240 GSM combed organic cotton pique knit with ribbed collar that refuses to curl, mother of pearl 2-button placket, and subtle tennis tail split vents.",
      category: "men",
      subCategory: "Polo",
      brand: "AURA Sport",
      price: 58,
      discountPrice: 48,
      images: [
        "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["S", "M", "L", "XL", "2XL"],
      colors: [
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Forest Green",
          hex: "#1F422F",
          images: [
            "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["polo", "pique", "casual", "smart-casual"],
      isFeatured: false,
      isNewArrival: true,
      ratingAvg: 4.7,
      ratingCount: 19,
      moq: 30,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 30, discountPercent: 12 },
        { minQty: 75, discountPercent: 20 },
        { minQty: 150, discountPercent: 30 },
      ],
    },
    {
      title: "Heritage Fine Cotton Festive Panjabi",
      slug: "heritage-fine-cotton-festive-panjabi",
      description: "Artisanal fine-count combed cotton Panjabi with intricate tonal threadwork embroidery on the Mandarin collar and placket. Designed for Eid festivities and weddings.",
      category: "men",
      subCategory: "Panjabi",
      brand: "AURA Heritage",
      price: 85,
      discountPrice: 72,
      images: [
        "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["38", "40", "42", "44", "46"],
      colors: [
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Burgundy",
          hex: "#631A24",
          images: [
            "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["panjabi", "traditional", "festive", "eid"],
      isFeatured: true,
      isNewArrival: true,
      ratingAvg: 4.9,
      ratingCount: 51,
      moq: 20,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 20, discountPercent: 10 },
        { minQty: 50, discountPercent: 18 },
        { minQty: 100, discountPercent: 26 },
      ],
    },
    {
      title: "Stretch Cotton Chino Trousers",
      slug: "stretch-cotton-chino-trousers",
      description: "Refined everyday trousers crafted from 98% cotton and 2% elastane for subtle flex. Features a tailored mid-rise silhouette and horn-look button closure.",
      category: "men",
      subCategory: "Pants",
      brand: "AURA Men",
      price: 78,
      discountPrice: 65,
      images: [
        "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["30", "32", "34", "36", "38"],
      colors: [
        {
          name: "Khaki",
          hex: "#C3B091",
          images: [
            "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Olive Green",
          hex: "#4B5320",
          images: [
            "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["chinos", "trousers", "workwear", "smart-casual"],
      isFeatured: false,
      isNewArrival: false,
      ratingAvg: 4.6,
      ratingCount: 23,
      moq: 25,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 25, discountPercent: 10 },
        { minQty: 60, discountPercent: 18 },
        { minQty: 120, discountPercent: 28 },
      ],
    },
    {
      title: "Tailored Wool Linen Blazer",
      slug: "tailored-wool-linen-blazer",
      description: "Half-canvassed single-breasted blazer woven in Biella, Italy from breathable wool and linen blend. Finished with patch pockets and soft unstructured shoulders.",
      category: "men",
      subCategory: "Jackets",
      brand: "AURA Sartorial",
      price: 245,
      discountPrice: 198,
      images: [
        "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["38R", "40R", "42R", "44R", "46R"],
      colors: [
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Desert Sand",
          hex: "#D2BBA0",
          images: [
            "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["blazer", "sartorial", "luxury", "formal"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 5.0,
      ratingCount: 17,
      moq: 10,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 10, discountPercent: 10 },
        { minQty: 25, discountPercent: 18 },
        { minQty: 50, discountPercent: 25 },
      ],
    },

    // ------------------------------------------
    // WOMEN'S APPAREL
    // ------------------------------------------
    {
      title: "Mulberry Silk Wrap Midi Dress",
      slug: "mulberry-silk-wrap-midi-dress",
      description: "Crafted from 19-momme pure mulberry silk with a flowing A-line silhouette, self-tie sash at waist, and graceful blouson sleeves with mother-of-pearl buttons.",
      category: "women",
      subCategory: "Dresses",
      brand: "AURA Femme",
      price: 195,
      discountPrice: 165,
      images: [
        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        {
          name: "Emerald Green",
          hex: "#097969",
          images: [
            "https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Burgundy",
          hex: "#631A24",
          images: [
            "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Champagne Gold",
          hex: "#F7E7CE",
          images: [
            "https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["silk", "dress", "evening", "cocktail", "luxury"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      ratingCount: 37,
      moq: 15,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 15, discountPercent: 8 },
        { minQty: 40, discountPercent: 16 },
        { minQty: 80, discountPercent: 25 },
      ],
    },
    {
      title: "Double-Breasted Wool Trench Coat",
      slug: "double-breasted-wool-trench-coat",
      description: "Iconic outerwear tailored from dense double-faced virgin wool with horn-button storm flaps, epaulettes, and buckled waist belt.",
      category: "women",
      subCategory: "Coats",
      brand: "AURA Outerwear",
      price: 285,
      discountPrice: 245,
      images: [
        "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1539533018447-63fcce667823?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        {
          name: "Camel",
          hex: "#C19A6B",
          images: [
            "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Jet Black",
          hex: "#111111",
          images: [
            "https://images.unsplash.com/photo-1539533018447-63fcce667823?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["trench coat", "wool", "outerwear", "winter"],
      isFeatured: true,
      isNewArrival: true,
      ratingAvg: 4.8,
      ratingCount: 21,
      moq: 10,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 10, discountPercent: 10 },
        { minQty: 25, discountPercent: 18 },
        { minQty: 50, discountPercent: 28 },
      ],
    },
    {
      title: "Embroidered Georgette Festive Kurti",
      slug: "embroidered-georgette-festive-kurti",
      description: "Floor-length flowing Kurti tailored from premium micro-georgette fabric featuring golden zari work, sequins, and sheer embroidered statement sleeves.",
      category: "women",
      subCategory: "Kurtis",
      brand: "AURA Traditional",
      price: 75,
      discountPrice: 59,
      images: [
        "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["S", "M", "L", "XL", "2XL"],
      colors: [
        {
          name: "Rose Blush",
          hex: "#E8C5C8",
          images: [
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Mint Green",
          hex: "#98FF98",
          images: [
            "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Royal Blue",
          hex: "#4169E1",
          images: [
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["kurti", "traditional", "festive", "ethnic", "eid"],
      isFeatured: true,
      isNewArrival: true,
      ratingAvg: 4.9,
      ratingCount: 46,
      moq: 20,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 20, discountPercent: 12 },
        { minQty: 50, discountPercent: 20 },
        { minQty: 100, discountPercent: 30 },
      ],
    },
    {
      title: "High-Rise Wide-Leg Linen Trousers",
      slug: "high-rise-wide-leg-linen-trousers",
      description: "Airy 100% Belgian flax linen trousers with clean front pleats, hidden slash pockets, and relaxed palazzo drape suitable for warm seasons.",
      category: "women",
      subCategory: "Pants",
      brand: "AURA Resort",
      price: 89,
      discountPrice: 75,
      images: [
        "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        {
          name: "Oatmeal Heather",
          hex: "#D9D0C7",
          images: [
            "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Terracotta",
          hex: "#E2725B",
          images: [
            "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["linen", "trousers", "summer", "relaxed"],
      isFeatured: false,
      isNewArrival: false,
      ratingAvg: 4.7,
      ratingCount: 18,
      moq: 20,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 20, discountPercent: 10 },
        { minQty: 50, discountPercent: 18 },
        { minQty: 100, discountPercent: 26 },
      ],
    },
    {
      title: "Cashmere Ribbed Turtleneck Top",
      slug: "cashmere-ribbed-turtleneck-top",
      description: "Featherlight yet insulating turtleneck sweater crafted from 2-ply Mongolian cashmere with a slim body-skimming fit and seamless finish.",
      category: "women",
      subCategory: "Sweaters",
      brand: "AURA Knitwear",
      price: 120,
      discountPrice: 99,
      images: [
        "https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        {
          name: "Ivory Cream",
          hex: "#FFFFF0",
          images: [
            "https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Dusty Rose",
          hex: "#DCAE96",
          images: [
            "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Jet Black",
          hex: "#111111",
          images: [
            "https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["turtleneck", "cashmere", "winter", "luxury"],
      isFeatured: false,
      isNewArrival: true,
      ratingAvg: 4.9,
      ratingCount: 31,
      moq: 15,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 15, discountPercent: 8 },
        { minQty: 40, discountPercent: 16 },
        { minQty: 80, discountPercent: 24 },
      ],
    },

    // ------------------------------------------
    // KIDS' APPAREL
    // ------------------------------------------
    {
      title: "Pure Linen Vacation Resort Shirt",
      slug: "pure-linen-vacation-resort-shirt",
      description: "Breathable European flax linen boys button-down shirt with Cuban camp collar and coconut husk buttons for warm summer holidays and family celebrations.",
      category: "kids",
      subCategory: "Boys Clothing",
      brand: "AURA Junior",
      price: 45,
      discountPrice: 38,
      images: [
        "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?q=80&w=900&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["3Y", "4Y", "6Y", "8Y", "10Y", "12Y"],
      colors: [
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Sky Blue",
          hex: "#87CEEB",
          images: [
            "https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Desert Sand",
          hex: "#D2BBA0",
          images: [
            "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["kids", "linen", "boys", "summer", "holiday"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 4.8,
      ratingCount: 14,
      moq: 30,
      isBulkAvailable: true,
      sizeSetPacks: "10 pcs: 2-4Y, 2-6Y, 2-8Y, 2-10Y, 2-12Y",
      bulkTiers: [
        { minQty: 30, discountPercent: 12 },
        { minQty: 60, discountPercent: 20 },
        { minQty: 120, discountPercent: 30 },
      ],
    },
    {
      title: "Girls Broderie Anglaise Tiered Dress",
      slug: "girls-broderie-anglaise-tiered-dress",
      description: "Airy pure cotton dress with delicate eyelet broderie embroidery, ruffled flutter sleeves, and button-back placket for festive and holiday occasions.",
      category: "kids",
      subCategory: "Girls Clothing",
      brand: "AURA Junior",
      price: 52,
      discountPrice: 0,
      images: [
        "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["3Y", "4Y", "6Y", "8Y", "10Y"],
      colors: [
        {
          name: "Crisp White",
          hex: "#FFFFFF",
          images: [
            "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Rose Blush",
          hex: "#E8C5C8",
          images: [
            "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Lemon Yellow",
          hex: "#FFF44F",
          images: [
            "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["kids", "dress", "broderie", "holiday", "girls"],
      isFeatured: true,
      isNewArrival: false,
      ratingAvg: 5.0,
      ratingCount: 16,
      moq: 25,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 25, discountPercent: 10 },
        { minQty: 50, discountPercent: 18 },
        { minQty: 100, discountPercent: 28 },
      ],
    },
    {
      title: "Heavyweight Fleece Pullover Hoodie",
      slug: "heavyweight-fleece-pullover-hoodie",
      description: "Super-soft brushed interior fleece hoodie with double-layer hood, kangaroo front pocket, and durable ribbed spandex cuffs built for active school days.",
      category: "kids",
      subCategory: "Hoodies",
      brand: "AURA Junior",
      price: 42,
      discountPrice: 34,
      images: [
        "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["4Y", "6Y", "8Y", "10Y", "12Y"],
      colors: [
        {
          name: "Heather Gray",
          hex: "#8E9196",
          images: [
            "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Navy Blue",
          hex: "#1B2A4A",
          images: [
            "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Coral Pink",
          hex: "#F88379",
          images: [
            "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["kids", "hoodie", "fleece", "warm", "school"],
      isFeatured: false,
      isNewArrival: true,
      ratingAvg: 4.8,
      ratingCount: 22,
      moq: 30,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 30, discountPercent: 12 },
        { minQty: 75, discountPercent: 20 },
        { minQty: 150, discountPercent: 30 },
      ],
    },
    {
      title: "Organic Cotton Ribbed Baby Romper",
      slug: "organic-cotton-ribbed-baby-romper",
      description: "GOTS-certified 100% organic cotton baby jumpsuit with wooden buttons, fold-over hand mittens, and snap closure along inseam for effortless diaper changes.",
      category: "kids",
      subCategory: "Baby",
      brand: "AURA Baby",
      price: 32,
      discountPrice: 26,
      images: [
        "https://images.unsplash.com/photo-1522771930-78848d9293e8?q=80&w=900&auto=format&fit=crop",
      ],
      sizes: ["0-3M", "3-6M", "6-12M", "12-18M"],
      colors: [
        {
          name: "Oatmeal Heather",
          hex: "#D9D0C7",
          images: [
            "https://images.unsplash.com/photo-1522771930-78848d9293e8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Rose Blush",
          hex: "#E8C5C8",
          images: [
            "https://images.unsplash.com/photo-1522771930-78848d9293e8?q=80&w=900&auto=format&fit=crop",
          ],
        },
        {
          name: "Sky Blue",
          hex: "#87CEEB",
          images: [
            "https://images.unsplash.com/photo-1522771930-78848d9293e8?q=80&w=900&auto=format&fit=crop",
          ],
        },
      ],
      tags: ["baby", "organic", "romper", "infant"],
      isFeatured: false,
      isNewArrival: false,
      ratingAvg: 5.0,
      ratingCount: 19,
      moq: 40,
      isBulkAvailable: true,
      bulkTiers: [
        { minQty: 40, discountPercent: 15 },
        { minQty: 100, discountPercent: 25 },
        { minQty: 250, discountPercent: 35 },
      ],
    },
  ];

  const enrichedProducts = rawProducts.map((p) => {
    const colorObjs = p.colors.map((c, idx) => ({
      _id: new mongoose.Types.ObjectId().toString(),
      name: c.name,
      hex: c.hex || COLOR_HEX_MAP[c.name] || "#333333",
      images: c.images || p.images,
      order: idx,
      priceOverride: null,
    }));

    const sizeObjs = p.sizes.map((s, idx) => {
      // Add price override on largest sizes (e.g. 2XL, 46, 12Y +$4) to demonstrate size-specific pricing
      const isExtraLarge = s === "2XL" || s === "46" || s === "12Y" || s === "46R";
      return {
        _id: new mongoose.Types.ObjectId().toString(),
        name: s,
        order: idx,
        priceOverride: isExtraLarge ? (p.discountPrice || p.price) + 4 : null,
      };
    });

    const slugClean = p.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const variants: any[] = [];

    for (const c of colorObjs) {
      for (const s of sizeObjs) {
        // Demonstrate low stock on select combinations
        const isLowStock = c.name === "Crisp White" && (s.name === "S" || s.name === "XS");
        const stock = isLowStock ? 3 : Math.floor(Math.random() * 45 + 15);
        const sku = `${slugClean}-${c.name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase()}-${s.name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()}`;

        // Price override inherits from size if size has an override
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

    const media: any[] = [];
    // Primary cover and color images
    colorObjs.forEach((c, idx) => {
      media.push({
        _id: new mongoose.Types.ObjectId().toString(),
        type: "image",
        url: c.images[0] || p.images[0],
        provider: "upload",
        poster: c.images[0] || p.images[0],
        colorId: c._id,
        order: idx,
        isCover: idx === 0,
      });
    });

    // If product has a video
    if ((p as any).videoUrl) {
      media.push({
        _id: new mongoose.Types.ObjectId().toString(),
        type: "video",
        url: (p as any).videoUrl,
        provider: "youtube",
        poster: p.images[0],
        colorId: colorObjs[0]._id,
        order: media.length,
        isCover: false,
      });
    }

    return {
      title: p.title,
      slug: p.slug,
      description: p.description,
      category: p.category,
      subCategory: p.subCategory,
      brand: p.brand,
      price: p.price,
      discountPrice: p.discountPrice,
      basePrice: p.price,
      salePrice: p.discountPrice && p.discountPrice > 0 ? p.discountPrice : null,
      images: p.images,
      colors: colorObjs,
      sizes: sizeObjs,
      variants,
      media,
      bulkTiers: p.bulkTiers,
      bulkPricing: (p.bulkTiers || []).map((t) => ({
        minQty: t.minQty,
        maxQty: t.minQty * 2,
        pricePerUnit: Math.round((p.discountPrice || p.price) * (1 - t.discountPercent / 100)),
      })),
      tags: p.tags,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
      moq: p.moq,
      isBulkAvailable: p.isBulkAvailable,
      sizeSetPacks: (p as any).sizeSetPacks || "",
    };
  });

  const createdProducts = await Product.create(enrichedProducts);
  console.log(`Created ${createdProducts.length} rich sample products across Men, Women, and Kids.`);

  // ==========================================
  // 3. Customer Reviews
  // ==========================================
  const reviewsData = [
    {
      productIndex: 0,
      rating: 5,
      comment: "The 120s Egyptian cotton has an incredible handfeel. Wore it to a board meeting and received multiple compliments on the collar shape.",
    },
    {
      productIndex: 0,
      rating: 5,
      comment: "Ordered 100 pieces for our hotel management staff. The embroidery and fit consistency across sizes are exceptional.",
    },
    {
      productIndex: 1,
      rating: 5,
      comment: "Legitimate Japanese selvedge denim. Stiff at first as real raw denim should be, but molds to your silhouette after a week.",
    },
    {
      productIndex: 2,
      rating: 5,
      comment: "Softest cashmere sweater in my wardrobe. Doesn't pill easily like cheaper fast fashion brands.",
    },
    {
      productIndex: 4,
      rating: 5,
      comment: "Pure traditional craftsmanship. The tonal embroidery on the placket is subtle and regal for Eid prayers.",
    },
    {
      productIndex: 7,
      rating: 5,
      comment: "The mulberry silk drape is flawless. The wrap design is flattering and the emerald green color is rich and deep.",
    },
    {
      productIndex: 8,
      rating: 4,
      comment: "Heavy, substantial virgin wool coat. Kept me warm through 2°C London mornings. Worth every penny.",
    },
    {
      productIndex: 9,
      rating: 5,
      comment: "Outstanding festive Kurti! The zari work catches ambient light beautifully without feeling overly gaudy.",
    },
    {
      productIndex: 12,
      rating: 5,
      comment: "Bought for my son's graduation holiday. Extremely breathable linen and the wooden buttons add a nice artisanal touch.",
    },
    {
      productIndex: 13,
      rating: 5,
      comment: "Delicate broderie embroidery and pure cotton lining so it doesn't itch. My daughter absolutely loves it.",
    },
  ];

  for (const r of reviewsData) {
    if (createdProducts[r.productIndex]) {
      await Review.create({
        user: retailUser._id,
        product: createdProducts[r.productIndex]._id,
        rating: r.rating,
        comment: r.comment,
      });
    }
  }
  console.log(`Created 10 verified customer reviews.`);

  // ==========================================
  // 4. Coupons
  // ==========================================
  await Coupon.create([
    {
      code: "WELCOME10",
      discountType: "percentage",
      value: 10,
      minPurchase: 60,
      expiry: new Date(Date.now() + 180 * 86400000),
      usageLimit: 500,
      isActive: true,
    },
    {
      code: "LUXE15",
      discountType: "percentage",
      value: 15,
      minPurchase: 100,
      expiry: new Date(Date.now() + 90 * 86400000),
      usageLimit: 300,
      isActive: true,
    },
    {
      code: "BULK20",
      discountType: "percentage",
      value: 20,
      minPurchase: 400,
      expiry: new Date(Date.now() + 365 * 86400000),
      usageLimit: 100,
      isActive: true,
    },
    {
      code: "EID50",
      discountType: "fixed",
      value: 50,
      minPurchase: 200,
      expiry: new Date(Date.now() + 60 * 86400000),
      usageLimit: 150,
      isActive: true,
    },
  ]);
  console.log(`Created 4 active promotional coupons (WELCOME10, LUXE15, BULK20, EID50).`);

  // ==========================================
  // 5. Bulk Requests (Admin CRM Desk)
  // ==========================================
  const shirtProd = createdProducts.find((p) => p.slug === "signature-egyptian-cotton-shirt")!;
  const poloProd = createdProducts.find((p) => p.slug === "heavyweight-pique-polo-shirt")!;
  const kurtiProd = createdProducts.find((p) => p.slug === "embroidered-georgette-festive-kurti")!;
  const denimProd = createdProducts.find((p) => p.slug === "raw-selvedge-denim-jeans")!;

  await BulkRequest.create([
    {
      name: "Tariqul Islam",
      phone: "+880 1711-234567",
      company: "Apex Tech Innovations Ltd",
      product: poloProd._id,
      estimatedQty: 200,
      message: "Need 200 heavyweight pique polo shirts in Navy Blue with embroidered company insignia for our corporate retreat.",
      status: "new",
      adminNotes: "Client requested digital embroidery mockups before price finalization.",
    },
    {
      name: "Julian Thorne",
      phone: "+44 20 7946 0912",
      company: "Thorne Contemporary London",
      product: shirtProd._id,
      estimatedQty: 120,
      message: "Inquiring about air freight delivery timeline to London for 120 Egyptian cotton shirts with custom woven neck labels.",
      status: "contacted",
      adminNotes: "Contacted on WhatsApp and emailed freight rate schedule.",
    },
    {
      name: "Sabrina Rahman",
      phone: "+880 1912-445566",
      company: "Aura Boutique Dhanmondi",
      product: kurtiProd._id,
      estimatedQty: 80,
      message: "Looking to stock 80 embroidered festive kurtis across Rose Blush and Mint Green colors for Eid sales.",
      status: "quoted",
      adminNotes: "Quoted $42 per unit (30% discount off retail). Validity till end of the month.",
    },
    {
      name: "Marcus Sterling",
      phone: "+1 (555) 431-8899",
      company: "Sterling Heritage Outfitters",
      product: denimProd._id,
      estimatedQty: 60,
      message: "Order confirmed for 60 pairs of Japanese selvedge denim jeans. Pre-pack ratio: 10-30, 20-32, 20-34, 10-36.",
      status: "confirmed",
      adminNotes: "Advance deposit received. Transferred production batch ticket to cutting floor.",
    },
    {
      name: "Kazi Nabil",
      phone: "+880 1611-998877",
      company: "Local Print House",
      product: poloProd._id,
      estimatedQty: 5,
      message: "Can you supply 5 pieces for sample test print?",
      status: "rejected",
      adminNotes: "Below factory MOQ (30 pcs). Referred customer to retail online store.",
    },
  ]);
  console.log(`Created 5 sample Bulk Requests spanning all status workflows (new, contacted, quoted, confirmed, rejected).`);

  // ==========================================
  // 6. Bulk Quotes (Commercial Quotations)
  // ==========================================
  const quote1 = await BulkQuote.create({
    quoteNumber: generateQuoteNumber(),
    user: wholesaleUser._id,
    guestName: wholesaleUser.name,
    guestEmail: wholesaleUser.email,
    guestPhone: wholesaleUser.phone,
    companyName: wholesaleUser.businessName || "Acme Luxury Apparel Group LLC",
    deliveryAddress: wholesaleUser.addresses[0]?.street + ", " + wholesaleUser.addresses[0]?.city,
    items: [
      {
        product: shirtProd._id,
        title: shirtProd.title,
        size: "L",
        color: "Crisp White",
        quantity: 100,
        unitPrice: 42,
      },
      {
        product: denimProd._id,
        title: denimProd.title,
        size: "34",
        color: "Jet Black",
        quantity: 50,
        unitPrice: 68,
      },
    ],
    message: "Need custom woven neck labels with 'Acme Private Capsule' branding. Delivery before holiday peak.",
    status: "quoted",
    quotedPrice: 7600, // 100 * 42 + 50 * 68 = 4200 + 3400 = 7600
    adminNote: "Quoted pricing reflects wholesale rate + tag insertion included. 18-day factory turnaround confirmed.",
    validUntil: new Date(Date.now() + 14 * 86400000),
  });

  await BulkQuote.create({
    quoteNumber: generateQuoteNumber(),
    guestName: "Julian Thorne",
    guestEmail: "julian@thorneboutique.co.uk",
    guestPhone: "+44 20 7946 0912",
    companyName: "Thorne Contemporary London",
    deliveryAddress: "18 Savile Row, Mayfair, London, UK",
    items: [
      {
        product: shirtProd._id,
        title: shirtProd.title,
        size: "M",
        color: "Navy Blue",
        quantity: 60,
        unitPrice: 49,
      },
    ],
    message: "Inquiring regarding air freight rates to London flagship location.",
    status: "pending",
    quotedPrice: 2940,
  });

  console.log(`Created 2 commercial B2B quotations (quoted & pending).`);

  // ==========================================
  // 7. Orders (Diverse Retail, Bulk, COD & bKash)
  // ==========================================

  // Order 1: Delivered retail order (Stripe, US)
  await Order.create({
    orderNumber: generateOrderNumber(),
    user: retailUser._id,
    customerName: retailUser.name,
    customerEmail: retailUser.email,
    customerPhone: retailUser.phone,
    items: [
      {
        product: shirtProd._id,
        productId: shirtProd._id.toString(),
        title: shirtProd.title,
        slug: shirtProd.slug,
        image: shirtProd.images[0],
        price: shirtProd.discountPrice || shirtProd.price,
        unitPrice: shirtProd.discountPrice || shirtProd.price,
        quantity: 1,
        qty: 1,
        size: "M",
        color: "Crisp White",
        colorName: "Crisp White",
        sku: "SIGNAT-CRI-M",
        isBulkTierApplied: false,
      },
    ],
    shippingAddress: retailUser.addresses[0],
    paymentMethod: "stripe",
    paymentStatus: "paid",
    orderStatus: "delivered",
    orderType: "retail",
    invoiceNumber: generateInvoiceNumber(),
    subtotal: 89,
    shippingFee: 15,
    discountAmount: 0,
    totalPrice: 104,
  });

  // Order 2: In-Transit Shipped retail order (bKash, Dhaka, Bangladesh)
  await Order.create({
    orderNumber: generateOrderNumber(),
    user: bangladeshiUser._id,
    customerName: bangladeshiUser.name,
    customerEmail: bangladeshiUser.email,
    customerPhone: bangladeshiUser.phone,
    items: [
      {
        product: kurtiProd._id,
        productId: kurtiProd._id.toString(),
        title: kurtiProd.title,
        slug: kurtiProd.slug,
        image: kurtiProd.images[0],
        price: kurtiProd.discountPrice || kurtiProd.price,
        unitPrice: kurtiProd.discountPrice || kurtiProd.price,
        quantity: 1,
        qty: 1,
        size: "L",
        color: "Rose Blush",
        colorName: "Rose Blush",
        sku: "EMBROI-ROS-L",
        isBulkTierApplied: false,
      },
      {
        product: poloProd._id,
        productId: poloProd._id.toString(),
        title: poloProd.title,
        slug: poloProd.slug,
        image: poloProd.images[0],
        price: poloProd.discountPrice || poloProd.price,
        unitPrice: poloProd.discountPrice || poloProd.price,
        quantity: 1,
        qty: 1,
        size: "XL",
        color: "Forest Green",
        colorName: "Forest Green",
        sku: "HEAVY-FOR-XL",
        isBulkTierApplied: false,
      },
    ],
    shippingAddress: bangladeshiUser.addresses[0],
    paymentMethod: "bkash",
    paymentStatus: "paid",
    orderStatus: "shipped",
    orderType: "retail",
    invoiceNumber: generateInvoiceNumber(),
    subtotal: 107, // 59 + 48
    shippingFee: 60, // Inside Dhaka ৳60
    discountAmount: 10,
    couponCode: "WELCOME10",
    totalPrice: 157,
    notes: "bKash TrxID: 9MK28A771P. Deliver after 4:00 PM.",
  });

  // Order 3: Processing COD order (Cash on Delivery, Chittagong)
  await Order.create({
    orderNumber: generateOrderNumber(),
    customerName: "Imran Hossain",
    customerEmail: "imran.ctg@gmail.com",
    customerPhone: "+880 1819-334455",
    items: [
      {
        product: denimProd._id,
        productId: denimProd._id.toString(),
        title: denimProd.title,
        slug: denimProd.slug,
        image: denimProd.images[0],
        price: denimProd.price,
        unitPrice: denimProd.price,
        quantity: 1,
        qty: 1,
        size: "32",
        color: "Jet Black",
        colorName: "Jet Black",
        sku: "RAWSEL-JET-32",
        isBulkTierApplied: false,
      },
    ],
    shippingAddress: {
      street: "GEC Circle, East Nasirabad",
      city: "Chittagong",
      state: "Chittagong",
      postalCode: "4000",
      country: "Bangladesh",
    },
    paymentMethod: "cod",
    paymentStatus: "pending",
    orderStatus: "processing",
    orderType: "retail",
    invoiceNumber: generateInvoiceNumber(),
    subtotal: 145,
    shippingFee: 120, // Outside Dhaka delivery
    discountAmount: 0,
    totalPrice: 265,
    notes: "Call before dispatch.",
  });

  // Order 4: Large B2B Wholesale Production Order (Advance Deposit Paid)
  await Order.create({
    orderNumber: generateOrderNumber(),
    user: wholesaleUser._id,
    customerName: wholesaleUser.name,
    customerEmail: wholesaleUser.email,
    customerPhone: wholesaleUser.phone,
    items: [
      {
        product: shirtProd._id,
        productId: shirtProd._id.toString(),
        title: shirtProd.title,
        slug: shirtProd.slug,
        image: shirtProd.images[0],
        price: 42,
        unitPrice: 42,
        quantity: 100,
        qty: 100,
        size: "L",
        color: "Crisp White",
        colorName: "Crisp White",
        sku: "SIGNAT-CRI-L",
        isBulkTierApplied: true,
      },
      {
        product: denimProd._id,
        productId: denimProd._id.toString(),
        title: denimProd.title,
        slug: denimProd.slug,
        image: denimProd.images[0],
        price: 68,
        unitPrice: 68,
        quantity: 50,
        qty: 50,
        size: "34",
        color: "Jet Black",
        colorName: "Jet Black",
        sku: "RAWSEL-JET-34",
        isBulkTierApplied: true,
      },
    ],
    shippingAddress: wholesaleUser.addresses[0],
    paymentMethod: "bank_transfer",
    paymentStatus: "partial",
    orderStatus: "processing",
    orderType: "bulk",
    quoteId: quote1._id,
    advancePaid: 3040, // 40% advance deposit paid
    dueBalance: 4560, // 60% balance upon factory dispatch
    invoiceNumber: generateInvoiceNumber(),
    subtotal: 7600,
    shippingFee: 0,
    discountAmount: 0,
    totalPrice: 7600,
    notes: "Production run initiated. 40% advance bank wire confirmed ($3,040). Balance due upon bill of lading.",
  });

  console.log(`Created 4 sample orders (Retail Delivered, bKash Shipped, COD Processing, Wholesale Bulk Advance Paid).`);

  console.log("==================================================");
  console.log("ALL DUMMY DATA SEEDED SUCCESSFULLY FOR ENTIRE APP!");
  console.log("==================================================");
  console.log("Admin Account:       admin@auraapparel.com / admin123456");
  console.log("Wholesale Account:   wholesale@acmebrand.com / wholesale123456");
  console.log("Retail Buyer (US):   buyer@example.com / buyer123456");
  console.log("Retail Buyer (BD):   tanvir@dhakaretail.com / buyer123456");
  console.log("Pending Wholesale:   corporate@bexiwear.com / wholesale123456");
  console.log("Active Coupons:      WELCOME10, LUXE15, BULK20, EID50");
  console.log("==================================================");

  await mongoose.disconnect();
}

// Execute directly if run via CLI
if (require.main === module) {
  runFullSeed().catch((err) => {
    console.error("Seeding error:", err);
    process.exit(1);
  });
}
