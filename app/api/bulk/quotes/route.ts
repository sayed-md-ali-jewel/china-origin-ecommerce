import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import Product from "@/models/Product";
import User from "@/models/User";
import { generateQuoteNumber } from "@/lib/utils";
import { sendEmail, buildQuoteNotificationEmail } from "@/lib/email";

const QuoteItemSchema = z.object({
  product: z.string().min(1, "Product ID is required"),
  size: z.string().min(1, "Size is required"),
  color: z.string().min(1, "Color is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
});

const CreateQuoteSchema = z.object({
  companyName: z.string().min(2, "Company name is required"),
  deliveryAddress: z.string().min(5, "Delivery address is required"),
  items: z.array(QuoteItemSchema).min(1, "At least one item is required in the quote"),
  guestName: z.string().optional(),
  guestEmail: z.string().email("Valid email is required"),
  guestPhone: z.string().optional(),
  message: z.string().optional(),
  expectedDeliveryDate: z.string().optional(),
  attachedFile: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10"));

    const query: any = {};

    if (session?.user && (session.user as any).role === "admin") {
      // Admin sees all quotes
      if (status) query.status = status;
      if (search) {
        query.$or = [
          { companyName: { $regex: search, $options: "i" } },
          { quoteNumber: { $regex: search, $options: "i" } },
          { guestEmail: { $regex: search, $options: "i" } },
        ];
      }
    } else if (session?.user) {
      // Logged in user sees quotes linked to their user account OR email
      const user = await User.findById((session.user as any).id);
      query.$or = [
        { user: (session.user as any).id },
        { guestEmail: (session.user as any).email },
      ];
      if (status) query.status = status;
    } else {
      // Guest query by email parameter (e.g. tracking quote status via email link)
      const guestEmail = searchParams.get("email");
      if (!guestEmail) {
        return NextResponse.json({ quotes: [], pagination: { total: 0 } });
      }
      query.guestEmail = guestEmail.toLowerCase();
    }

    const skip = (page - 1) * limit;

    const [quotes, total] = await Promise.all([
      BulkQuote.find(query)
        .populate("items.product", "title slug images price bulkPricing moq")
        .populate("user", "name email phone businessName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BulkQuote.countDocuments(query),
    ]);

    return NextResponse.json({
      quotes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to retrieve quotes" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const parsed = CreateQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const data = parsed.data;

    // Populate item titles and verify product existence
    const verifiedItems = [];
    let estimatedTotal = 0;

    for (const item of data.items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${item.product}` },
          { status: 400 }
        );
      }

      const unitPrice = product.price;
      estimatedTotal += unitPrice * item.quantity;

      verifiedItems.push({
        product: product._id,
        title: product.title,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unitPrice,
      });
    }

    const quoteNumber = generateQuoteNumber();

    const quote = await BulkQuote.create({
      quoteNumber,
      user: session?.user ? (session.user as any).id : undefined,
      guestName: data.guestName || (session?.user?.name || ""),
      guestEmail: data.guestEmail.toLowerCase(),
      guestPhone: data.guestPhone || "",
      companyName: data.companyName,
      deliveryAddress: data.deliveryAddress,
      items: verifiedItems,
      message: data.message || "",
      expectedDeliveryDate: data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : undefined,
      status: "pending",
      quotedPrice: estimatedTotal,
      attachedFile: data.attachedFile || "",
    });

    // Notify customer
    sendEmail({
      to: data.guestEmail,
      subject: `Quotation Request Received #${quoteNumber} - ${process.env.NEXT_PUBLIC_BRAND_NAME || "CHINA ORIGIN"}`,
      html: buildQuoteNotificationEmail(quoteNumber, "Pending Review", data.companyName),
    }).catch(console.error);

    return NextResponse.json(
      {
        message: "Quote request submitted successfully",
        quoteId: quote._id,
        quoteNumber: quote.quoteNumber,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create quote error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to submit quote request" },
      { status: 500 }
    );
  }
}

