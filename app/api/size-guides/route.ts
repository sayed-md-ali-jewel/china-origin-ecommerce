import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import SizeGuide from "@/models/SizeGuide";
import { slugify } from "@/lib/utils";

const DEFAULT_SIZE_GUIDES = [
  {
    name: "Standard Tops",
    slug: "standard-tops",
    description: "XS–XL Chest & Length",
    headers: ["Size", "Chest / Bust", "Waist", "Hips", "Length"],
    rows: [
      ["XS", '34 - 36" (86-91 cm)', '28 - 30" (71-76 cm)', '35 - 37" (89-94 cm)', '27" (69 cm)'],
      ["S", '36 - 38" (91-96 cm)', '30 - 32" (76-81 cm)', '37 - 39" (94-99 cm)', '28" (71 cm)'],
      ["M", '38 - 40" (96-101 cm)', '32 - 34" (81-86 cm)', '39 - 41" (99-104 cm)', '29" (74 cm)'],
      ["L", '40 - 42" (101-106 cm)', '34 - 36" (86-91 cm)', '41 - 43" (104-109 cm)', '30" (76 cm)'],
      ["XL", '42 - 44" (106-112 cm)', '36 - 38" (91-96 cm)', '43 - 45" (109-114 cm)', '31" (79 cm)'],
    ],
  },
  {
    name: "Oversized / Boxy",
    slug: "oversized-tees",
    description: "Relaxed Shoulder & Drop",
    headers: ["Size", "Chest (Relaxed)", "Shoulder", "Sleeve", "Length"],
    rows: [
      ["S", '42" (107 cm)', '20.5" (52 cm)', '8.5" (21.5 cm)', '27.5" (70 cm)'],
      ["M", '44" (112 cm)', '21.5" (54.5 cm)', '9.0" (23 cm)', '28.5" (72.5 cm)'],
      ["L", '46" (117 cm)', '22.5" (57 cm)', '9.5" (24 cm)', '29.5" (75 cm)'],
      ["XL", '49" (124 cm)', '23.5" (60 cm)', '10.0" (25.5 cm)', '30.5" (77.5 cm)'],
    ],
  },
  {
    name: "Bottoms & Denim",
    slug: "bottoms-denim",
    description: "Waist 28–36 & Inseam",
    headers: ["Size", "Waist", "Hip", "Inseam", "Leg Opening"],
    rows: [
      ["28 / XS", '28 - 29" (71-74 cm)', '35 - 36" (89-91 cm)', '30" (76 cm)', '14.5" (37 cm)'],
      ["30 / S", '30 - 31" (76-79 cm)', '37 - 38" (94-97 cm)', '31" (79 cm)', '15.0" (38 cm)'],
      ["32 / M", '32 - 33" (81-84 cm)', '39 - 40" (99-102 cm)', '32" (81 cm)', '15.5" (39 cm)'],
      ["34 / L", '34 - 35" (86-89 cm)', '41 - 42" (104-107 cm)', '32" (81 cm)', '16.0" (41 cm)'],
      ["36 / XL", '36 - 37" (91-94 cm)', '43 - 44" (109-112 cm)', '32" (81 cm)', '16.5" (42 cm)'],
    ],
  },
  {
    name: "Women's Tailored",
    slug: "womens-tailored",
    description: "Bust, Waist & Hips",
    headers: ["Size", "Bust", "Waist", "Hips", "Length"],
    rows: [
      ["XS (0-2)", '32 - 33" (81-84 cm)', '24 - 25" (61-64 cm)', '34 - 35" (86-89 cm)', '35" (89 cm)'],
      ["S (4-6)", '34 - 35" (86-89 cm)', '26 - 27" (66-69 cm)', '36 - 37" (91-94 cm)', '36" (91 cm)'],
      ["M (8-10)", '36 - 37" (91-94 cm)', '28 - 29" (71-74 cm)', '38 - 39" (97-99 cm)', '37" (94 cm)'],
      ["L (12-14)", '38 - 40" (97-102 cm)', '30 - 32" (76-81 cm)', '40 - 42" (102-107 cm)', '38" (97 cm)'],
    ],
  },
  {
    name: "Kids Apparel",
    slug: "kids-apparel",
    description: "Ages 4–14 & Height",
    headers: ["Size", "Age", "Height", "Chest", "Waist"],
    rows: [
      ["XS (4-5)", "4 - 5 yrs", '41 - 44" (104-112 cm)', '22 - 23" (56-58 cm)', '21" (53 cm)'],
      ["S (6-7)", "6 - 7 yrs", '45 - 49" (114-124 cm)', '24 - 25" (61-64 cm)', '22" (56 cm)'],
      ["M (8-10)", "8 - 10 yrs", '50 - 54" (127-137 cm)', '26 - 27" (66-69 cm)', '23.5" (60 cm)'],
      ["L (12-14)", "12 - 14 yrs", '55 - 60" (140-152 cm)', '28 - 30" (71-76 cm)', '25" (64 cm)'],
    ],
  },
];

export async function GET() {
  try {
    await connectToDatabase();
    const count = await SizeGuide.countDocuments();
    if (count === 0) {
      await SizeGuide.insertMany(DEFAULT_SIZE_GUIDES);
    }
    const guides = await SizeGuide.find({}).sort({ createdAt: 1 }).lean();
    return NextResponse.json(guides);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch size guides" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const headers = Array.isArray(body.headers) ? body.headers.map(String) : [];
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (!name) {
      return NextResponse.json({ error: "Size guide name is required" }, { status: 400 });
    }
    if (headers.length < 2 || rows.length < 1) {
      return NextResponse.json(
        { error: "At least 2 columns and 1 row are required" },
        { status: 400 }
      );
    }

    const baseSlug = slugify(name) || "size-guide";
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await SizeGuide.findOne({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const created = await SizeGuide.create({
      name,
      slug: uniqueSlug,
      description,
      headers,
      rows,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create size guide" },
      { status: 500 }
    );
  }
}
