import { NextResponse } from "next/server";
import Stripe from "stripe";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";

export async function POST(req: Request) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecretKey || stripeSecretKey.includes("placeholder") || !webhookSecret) {
    return NextResponse.json({ received: true, note: "Mock mode active" });
  }

  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: "2024-11-20.acacia" as any,
  });

  const payload = await req.text();
  const sig = req.headers.get("stripe-signature");

  let event: Stripe.Event;

  try {
    if (!sig) throw new Error("Missing stripe signature");
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
  } catch (err: any) {
    console.error("Stripe webhook verification error:", err.message);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    const isAdvance = session.metadata?.isAdvance === "true";

    if (orderId) {
      await connectToDatabase();
      const order = await Order.findById(orderId);
      if (order) {
        order.paymentStatus = isAdvance ? "partial" : "paid";
        order.orderStatus = "processing";
        await order.save();
      }
    }
  }

  return NextResponse.json({ received: true });
}

