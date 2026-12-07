import assert from "node:assert/strict";
import { verifySSLCommerzPayloadMatch } from "./sslcommerz";

// Run with: npx tsx lib/sslcommerz.test.ts
assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "VALID", tran_id: "SSL-ORD1-123", amount: "1250.00", currency: "BDT" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  true
);

assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "VALIDATED", tran_id: "SSL-ORD1-123", amount: 1250, currency: "BDT" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  true
);

assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "FAILED", tran_id: "SSL-ORD1-123", amount: "1250.00", currency: "BDT" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  false
);

assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "VALID", tran_id: "SSL-WRONG", amount: "1250.00", currency: "BDT" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  false
);

assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "VALID", tran_id: "SSL-ORD1-123", amount: "900.00", currency: "BDT" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  false
);

assert.equal(
  verifySSLCommerzPayloadMatch(
    { status: "VALID", tran_id: "SSL-ORD1-123", amount: "1250.00", currency: "USD" },
    { tranId: "SSL-ORD1-123", amount: 1250, currency: "BDT" }
  ).ok,
  false
);

console.log("All SSLCommerz validation tests passed!");
