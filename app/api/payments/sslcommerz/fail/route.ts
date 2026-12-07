import { NextResponse } from "next/server";
import {
  extractSSLCommerzParams,
  processSSLCommerzFailureOrCancel,
} from "@/lib/sslcommerzCallbackHelper";

async function handleFail(req: Request) {
  const origin = new URL(req.url).origin;
  try {
    const params = await extractSSLCommerzParams(req);
    const { orderId } = await processSSLCommerzFailureOrCancel(params, "failed");
    const target = orderId
      ? `${origin}/checkout?payment=failed&orderId=${orderId}`
      : `${origin}/checkout?payment=failed`;
    return NextResponse.redirect(target, { status: 303 });
  } catch (err: any) {
    console.error("[SSLCommerz Fail Callback Error]", err?.message);
    return NextResponse.redirect(`${origin}/checkout?payment=failed`, {
      status: 303,
    });
  }
}

export async function POST(req: Request) {
  return handleFail(req);
}

export async function GET(req: Request) {
  return handleFail(req);
}
