import { NextResponse } from "next/server";
import {
  extractSSLCommerzParams,
  processSSLCommerzSuccess,
} from "@/lib/sslcommerzCallbackHelper";

async function handleSuccess(req: Request) {
  const origin = new URL(req.url).origin;
  try {
    const params = await extractSSLCommerzParams(req);
    const result = await processSSLCommerzSuccess(params, origin);

    if (result.ok && result.orderId) {
      return NextResponse.redirect(
        `${origin}/order-confirmation/${result.orderId}?payment=sslcommerz_success`,
        { status: 303 }
      );
    }

    const failTarget = result.orderId
      ? `${origin}/checkout?payment=failed&orderId=${result.orderId}`
      : `${origin}/checkout?payment=failed`;
    return NextResponse.redirect(failTarget, { status: 303 });
  } catch (err: any) {
    console.error("[SSLCommerz Success Callback Error]", err?.message);
    return NextResponse.redirect(`${origin}/checkout?payment=failed`, {
      status: 303,
    });
  }
}

export async function POST(req: Request) {
  return handleSuccess(req);
}

export async function GET(req: Request) {
  return handleSuccess(req);
}
