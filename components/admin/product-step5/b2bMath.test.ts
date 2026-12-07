import assert from "node:assert/strict";
import {
  computeTierRows,
  calculateWholesaleQuote,
  formatPrePackString,
  parsePrePackTotal,
} from "./b2bMath";

// Run with: npx tsx components/admin/product-step5/b2bMath.test.ts
const tiers = [
  { minQty: 100, discountPercent: 20 },
  { minQty: 10, discountPercent: 5 },
  { minQty: 50, discountPercent: 12 },
];

const rows = computeTierRows(tiers, 125, 100, 25);
assert.equal(rows[0].minQty, 10);
assert.equal(rows[0].rangeLabel, "10 – 49 pcs");
assert.equal(rows[0].unitPrice, 119);
assert.equal(rows[0].issues.includes("Starts below MOQ (25 pcs)"), true);

assert.equal(rows[1].rangeLabel, "50 – 99 pcs");
assert.equal(rows[1].unitPrice, 110);
assert.equal(rows[2].rangeLabel, "100+ pcs");
assert.equal(rows[2].unitPrice, 100);

const quote = calculateWholesaleQuote(75, tiers, 125, 100);
assert.equal(quote.tierNumber, 2);
assert.equal(quote.unitPrice, 110);
assert.equal(quote.total, 8250);
assert.equal(quote.profit, 750);

const pack = formatPrePackString({ S: 1, M: 2, L: 2, XL: 1 });
assert.equal(pack, "6 pcs: 1S-2M-2L-1XL pre-pack");
assert.equal(parsePrePackTotal(pack), 6);

console.log("All b2bMath tests passed!");
