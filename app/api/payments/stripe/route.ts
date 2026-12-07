import { NextResponse } from "next/server";
import Stripe from "stripe";
import { BRAND } from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const { orderId, orderNumber, amount, customerEmail, isAdvance = false } = await req.json();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    const isMock = !stripeSecretKey || stripeSecretKey.includes("placeholder");

    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

    if (isMock) {
      // Graceful test simulator for local development without external credentials
      return NextResponse.json({
        mock: true,
        clientSecret: `mock_pi_${Date.now()}_secret_${Math.random().toString(36).substring(7)}`,
        checkoutUrl: `${appUrl}/order-confirmation/${orderId}?status=success&mock_payment=true`,
      });
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2024-11-20.acacia" as any,
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${BRAND.name} Order #${orderNumber} ${isAdvance ? "(Deposit Advance)" : ""}`,
              description: isAdvance
                ? "40% advance deposit for bulk production order"
                : "Full order payment",
            },
            unit_amount: Math.round(amount * 100), // Stripe takes cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId,
        orderNumber,
        isAdvance: isAdvance ? "true" : "false",
      },
      success_url: `${appUrl}/order-confirmation/${orderId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout?cancelled=true`,
    });

    return NextResponse.json({
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (error: any) {
    console.error("Stripe session creation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to initialize payment session" },
      { status: 500 }
    );
  }
}
