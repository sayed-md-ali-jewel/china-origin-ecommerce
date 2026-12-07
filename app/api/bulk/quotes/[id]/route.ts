import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import { sendEmail, buildQuoteNotificationEmail } from "@/lib/email";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  try {
    await connectToDatabase();
    const { id } = params;

    let query: any = {};
    if (mongoose.Types.ObjectId.isValid(id)) {
      query._id = id;
    } else {
      query.quoteNumber = id;
    }

    const quote = await BulkQuote.findOne(query)
      .populate("items.product", "title slug images price discountPrice bulkPricing moq isBulkAvailable")
      .populate("user", "name email phone businessName")
      .lean();

    if (!quote) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    return NextResponse.json(quote);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch quotation" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const quote = await BulkQuote.findById(params.id);
    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    const body = await req.json();
    const isAdmin = session?.user && (session.user as any).role === "admin";
    const isOwner = session?.user && quote.user && quote.user.toString() === (session.user as any).id;

    // Admin updates: set quotedPrice, validUntil, adminNote, status
    if (isAdmin) {
      if (body.quotedPrice !== undefined) quote.quotedPrice = body.quotedPrice;
      if (body.unitPriceOffered !== undefined) quote.unitPriceOffered = body.unitPriceOffered;
      if (body.adminNote !== undefined) quote.adminNote = body.adminNote;
      if (body.validUntil !== undefined) quote.validUntil = new Date(body.validUntil);
      if (body.status) quote.status = body.status;

      await quote.save();

      // Notify customer of new quote price
      if (quote.guestEmail && (body.status === "quoted" || body.quotedPrice)) {
        sendEmail({
          to: quote.guestEmail,
          subject: `Quotation #${quote.quoteNumber} Ready - ${quote.companyName}`,
          html: buildQuoteNotificationEmail(
            quote.quoteNumber,
            quote.status,
            quote.companyName,
            quote.quotedPrice
          ),
        }).catch(console.error);
      }

      return NextResponse.json({ message: "Quote updated by admin", quote });
    }

    // Customer actions: Accept, Negotiate, Reject
    const { action, clientFeedback } = body;

    if (action === "accept") {
      quote.status = "accepted";
      if (clientFeedback) quote.clientFeedback = clientFeedback;
    } else if (action === "negotiate") {
      quote.status = "negotiating";
      quote.clientFeedback = clientFeedback || "Client requested revised pricing.";
    } else if (action === "reject") {
      quote.status = "rejected";
      if (clientFeedback) quote.clientFeedback = clientFeedback;
    } else {
      return NextResponse.json({ error: "Invalid quote action" }, { status: 400 });
    }

    await quote.save();

    return NextResponse.json({
      message: `Quote marked as ${quote.status}`,
      quote,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update quote" },
      { status: 500 }
    );
  }
}

