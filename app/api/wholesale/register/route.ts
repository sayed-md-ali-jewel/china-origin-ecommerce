import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import { sendEmail } from "@/lib/email";
import { BRAND } from "@/lib/constants";

const WholesaleRegisterSchema = z.object({
  businessName: z.string().min(2, "Company / Business name is required"),
  taxId: z.string().min(2, "Tax ID / BIN / TIN is required"),
  phone: z.string().min(5, "Contact phone is required"),
  businessType: z.string().optional(),
  annualVolume: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "Please log in or create an account first to submit a wholesale application." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = WholesaleRegisterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userId = (session.user as any).id;
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { businessName, taxId, phone } = parsed.data;

    user.businessName = businessName;
    user.taxId = taxId;
    user.phone = phone;
    user.accountType = "wholesale";
    user.wholesaleStatus = "pending";

    await user.save();

    // Notify user via email
    sendEmail({
      to: user.email,
      subject: `Wholesale Application Received - ${BRAND.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: #121212;">Wholesale Account Application</h2>
          <p>Dear ${user.name},</p>
          <p>Thank you for applying for a corporate B2B Wholesale Account for <strong>${businessName}</strong>.</p>
          <p>Our commercial accounts team is reviewing your credentials (Tax ID: ${taxId}). Approvals typically take 1-2 business days.</p>
          <p>Once approved, your account will immediately unlock wholesale tier pricing and exclusive volume discounts across our entire catalog.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="font-size: 12px; color: #888;">${BRAND.name} B2B Wholesale Division</p>
        </div>
      `,
    }).catch(console.error);

    return NextResponse.json({
      message: "Wholesale application submitted successfully. Pending admin approval.",
      wholesaleStatus: "pending",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to submit wholesale application" },
      { status: 500 }
    );
  }
}

