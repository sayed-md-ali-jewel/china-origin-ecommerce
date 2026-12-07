import { NextResponse } from "next/server";
import {
  extractSSLCommerzParams,
  processSSLCommerzSuccess,
  processSSLCommerzFailureOrCancel,
} from "@/lib/sslcommerzCallbackHelper";

export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  try {
    const params = await extractSSLCommerzParams(req);
    const status = (params.status || "").toUpperCase();

    if (status === "VALID" || status === "VALIDATED") {
      const result = await processSSLCommerzSuccess(params, origin);
      return NextResponse.json({
        received: true,
        validated: result.ok,
        alreadyProcessed: result.alreadyProcessed || false,
      });
    }

    if (status === "FAILED") {
      await processSSLCommerzFailureOrCancel(params, "failed");
    } else if (status === "CANCELLED") {
      await processSSLCommerzFailureOrCancel(params, "cancelled");
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("[SSLCommerz IPN Error]", err?.message);
    return NextResponse.json({ received: false, error: "IPN processing error" }, { status: 500 });
  }
}
