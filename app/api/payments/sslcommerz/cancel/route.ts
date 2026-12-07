import { NextResponse } from "next/server";
import {
  extractSSLCommerzParams,
  processSSLCommerzFailureOrCancel,
} from "@/lib/sslcommerzCallbackHelper";

async function handleCancel(req: Request) {
  const origin = new URL(req.url).origin;
  try {
    const params = await extractSSLCommerzParams(req);
    const { orderId } = await processSSLCommerzFailureOrCancel(params, "cancelled");
    const target = orderId
      ? `${origin}/checkout?payment=cancelled&orderId=${orderId}`
      : `${origin}/checkout?payment=cancelled`;
    return NextResponse.redirect(target, { status: 303 });
  } catch (err: any) {
    console.error("[SSLCommerz Cancel Callback Error]", err?.message);
    return NextResponse.redirect(`${origin}/checkout?payment=cancelled`, {
      status: 303,
    });
  }
}

export async function POST(req: Request) {
  return handleCancel(req);
}

export async function GET(req: Request) {
  return handleCancel(req);
}
